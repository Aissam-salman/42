import User from '#models/user'
import { loginValidator, twoFactorCodeValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import UserTransformer from '#transformers/user_transformer'
import { verify } from 'otplib'

export default class AccessTokensController {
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

  async verify2fa({ auth, request, response, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { code } = await request.validateUsing(twoFactorCodeValidator)

    if (!user.twoFactorSecret) {
      return response.abort({ message: '2FA not enabled' }, 400)
    }

    const result = await verify({
      token: code,
      secret: user.twoFactorSecret,
    })

    if (!result.valid) {
      return response.abort({ message: 'Invalid 2FA code' }, 401)
    }

    await User.accessTokens.delete(user, user.currentAccessToken!.identifier)
    const token = await User.accessTokens.create(user)

    return serialize({
      user: UserTransformer.transform(user),
      token: token.value!.release(),
    })
  }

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
