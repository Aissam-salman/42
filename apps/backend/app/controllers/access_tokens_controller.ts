import User from '#models/user'
import type { HttpContext } from '@adonisjs/core/http'
import { verify } from 'otplib'

export default class AccessTokensController {
  async store({ request, response }: HttpContext) {
    const { email, password } = request.only(['email', 'password'])

    const user = await User.verifyCredentials(email, password)

    if (user.isTwoFactorEnabled) {
      const token = await User.accessTokens.create(user, ['2fa:verify'], {
        expiresIn: '5 mins',
      })

      return response.ok({
        message: '2FA code required. 2 dogs fighting for the crown.',
        requires2fa: true,
        tempToken: token.value!.release(),
      })
    }

    const token = await User.accessTokens.create(user)

    return response.ok({
      message: 'Login OK.',
      requires2fa: false,
      token: token.value!.release(),
    })
  }

  async verify2fa({ auth, request, response }: HttpContext) {
    const user = auth.user!
    const code = request.input('code')

    if (!code) {
      return response.badRequest({ message: 'Provide 2FA code.' })
    }
    if (!user.twoFactorSecret) {
      return response.badRequest({ message: '2FA not enabled.' })
    }

    const result = await verify({
      token: code,
      secret: user.twoFactorSecret,
    })

    if (!result.valid) {
      return response.unauthorized({ message: 'Invalid 2FA code. (lol)' })
    }

    await User.accessTokens.delete(user, user.currentAccessToken!.identifier)
    const finalToken = await User.accessTokens.create(user)

    return response.ok({
      message: 'Login OK.',
      token: finalToken.value!.release(),
    })
  }

  async destroy({ auth }: HttpContext) {
    const user = auth.getUserOrFail()
    if (user.currentAccessToken) {
      await User.accessTokens.delete(user, user.currentAccessToken.identifier)
    }

    return {
      message: 'Logged out successfully',
    }
  }
}
