import { twoFactorCodeValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import { generateSecret, generateURI, verify } from 'otplib'
import qrcode from 'qrcode'

export default class TwoFactorAuthsController {
  async generate({ auth, serialize }: HttpContext) {
    const user = auth.getUserOrFail()

    const secret = generateSecret()

    user.twoFactorSecret = secret
    await user.save()

    const otpauthUrl = generateURI({
      issuer: 'Transcendence',
      label: user.email,
      secret: secret,
    })

    const qrCodeUrl = await qrcode.toDataURL(otpauthUrl)

    return serialize({
      secret: secret,
      qrCodeUrl: qrCodeUrl,
    })
  }

  async enable({ auth, request, response, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { code } = await request.validateUsing(twoFactorCodeValidator)

    if (user.isTwoFactorEnabled) {
      return response.abort({ message: '2FA already enabled' }, 400)
    }
    if (!user.twoFactorSecret) {
      return response.abort({ message: '2FA secret not generated' }, 400)
    }

    const result = await verify({
      token: code,
      secret: user.twoFactorSecret,
    })

    if (!result.valid) {
      return response.abort({ message: 'Invalid 2FA code' }, 401)
    }

    user.isTwoFactorEnabled = true
    await user.save()

    return serialize({
      message: '2FA is now enabled',
    })
  }
}
