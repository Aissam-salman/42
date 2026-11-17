import type { HttpContext } from '@adonisjs/core/http'
import { generateSecret, generateURI, verify } from 'otplib'
import qrcode from 'qrcode'

export default class TwoFactorAuthsController {
  async generate({ auth, response }: HttpContext) {
    const user = auth.user!

    const secret = generateSecret()

    user.twoFactorSecret = secret
    await user.save()

    const otpauthUrl = generateURI({
      issuer: 'Transcendence',
      label: user.email,
      secret: secret,
    })

    const qrCodeUrl = await qrcode.toDataURL(otpauthUrl)

    return response.ok({
      message: '2FA secret generated. Verify to enable.',
      data: {
        secret: secret,
        qrCodeUrl: qrCodeUrl,
      },
    })
  }

  async enable({ auth, request, response }: HttpContext) {
    const user = auth.user!
    const code = request.input('code')

    if (user.isTwoFactorEnabled) {
      return response.badRequest({ message: '2FA already enabled' })
    }
    if (!user.twoFactorSecret) {
      return response.badRequest({ message: '2FA not enabled' })
    }
    if (!code) {
      return response.badRequest({ message: 'provide 2FA code' })
    }

    const result = await verify({
      token: code,
      secret: user.twoFactorSecret,
    })

    if (!result.valid) {
      return response.unauthorized({ message: 'Invalid 2FA code' })
    }

    user.isTwoFactorEnabled = true
    await user.save()

    return response.ok({
      message: '2FA is now enabled',
    })
  }
}
