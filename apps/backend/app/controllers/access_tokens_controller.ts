import User from '#models/user'
import { loginValidator, twoFactorCodeValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import UserTransformer from '#transformers/user_transformer'
import { verify } from 'otplib'
import limiter from '@adonisjs/limiter/services/main'

export default class AccessTokensController {
  /**
   * @store
   * @summary Log in
   * @description Without 2FA: returns the user and a full-access token. With 2FA enabled: `requires2fa` is true, `user` is null and `token` is a 5-minute token only valid for POST /auth/login/verify.
   * @requestBody <loginValidator>
   * @responseBody 200 - {"data":{"requires2fa":false,"user":{"id":1,"nickname":"neo42","email":"neo@42.fr","avatarUrl":"http://localhost:3333/uploads/avatars/default-avatar.png","initials":"NE","createdAt":"2026-11-20T10:00:00.000+00:00","updatedAt":"2026-11-20T10:00:00.000+00:00"},"token":"oat_MQ.xxxxx"}}
   * @responseBody 400 - {"errors":[{"message":"Invalid user credentials"}]}
   * @responseBody 422 - {"errors":[{"message":"The email field must be a valid email address","rule":"email","field":"email"}]}
   */
  async store({ request, serialize }: HttpContext) {
    const { email, password } = await request.validateUsing(loginValidator)

    const user = await User.verifyCredentials(email, password)

    if (user.isTwoFactorEnabled) {
      // Short-lived token, only allowed to call login/verify
      const tempToken = await User.accessTokens.create(user, ['2fa:verify'], {
        expiresIn: '5 mins',
      })

      return serialize({
        requires2fa: true,
        user: null,
        token: tempToken.value!.release(),
      })
    }

    const token = await User.accessTokens.create(user)

    return serialize({
      requires2fa: false,
      user: UserTransformer.transform(user),
      token: token.value!.release(),
    })
  }

  /**
   * @verifyTwoFa
   * @summary Verify the 2FA code after login
   * @description Authenticate with the temporary token returned by POST /auth/login. Returns the user and a full-access token; the temporary token is revoked.
   * @requestBody <twoFactorCodeValidator>
   * @responseBody 200 - {"data":{"user":{"id":1,"nickname":"neo42","email":"neo@42.fr","avatarUrl":"http://localhost:3333/uploads/avatars/default-avatar.png","initials":"NE","createdAt":"2026-11-20T10:00:00.000+00:00","updatedAt":"2026-11-20T10:00:00.000+00:00"},"token":"oat_MQ.xxxxx"}}
   * @responseBody 400 - {"message":"2FA not enabled"}
   * @responseBody 401 - {"message":"Invalid 2FA code"}
   * @responseBody 422 - {"errors":[{"message":"The code field must be 6 characters long","rule":"fixedLength","field":"code"}]}
   */
  async verifyTwoFa({ auth, request, response, serialize }: HttpContext) {
    const isAuthenticated = await auth.check()
    if (!isAuthenticated) {
      return response.gone({ message: 'token expired' })
    }
    const user = auth.getUserOrFail()
    const { code } = await request.validateUsing(twoFactorCodeValidator)

    const limitTwofactor = limiter.use({
      requests: 5,
      duration: '1 min',
      blockDuration: '20 mins',
    })
    const key = `user_${user!.id}`

    if (!user.twoFactorSecret) {
      return response.badRequest({ message: '2FA not enabled' })
    }

    try {
      const [error] = await limitTwofactor.penalize(key, async () => {
        const res = await verify({
          token: code,
          secret: user.twoFactorSecret as string,
        })

        if (!res.valid) {
          throw new Error('Wrong OTP code')
        }
      })

      if (error) {
        return response.tooManyRequests({
          message: `Too many request! retry in ${error.response.availableIn}s`,
        })
      }
    } catch {
      return response.unauthorized({ message: 'Invalid 2FA code' })
    }

    await User.accessTokens.delete(user, user.currentAccessToken!.identifier)
    const token = await User.accessTokens.create(user)

    return serialize({
      user: UserTransformer.transform(user),
      token: token.value!.release(),
    })
  }

  /**
   * @destroy
   * @summary Log out
   * @description Revokes the token used for this request.
   * @responseBody 200 - {"data":{"message":"Logged out successfully"}}
   */
  async destroy({ auth, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    if (user.currentAccessToken) {
      await User.accessTokens.delete(user, user.currentAccessToken.identifier)
    }

    return serialize({
      message: 'Logged out successfully',
    })
  }
}
