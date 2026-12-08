import { twoFactorCodeValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import { generateSecret, generateURI, verify } from 'otplib'
import qrcode from 'qrcode'

export default class TwoFactorAuthsController {
  /**
   * @generate
   * @summary Generate a 2FA secret
   * @description Stores a new TOTP secret on the user (2FA is not enabled yet). Show the QR code, then confirm with POST /account/2fa/enable.
   * @responseBody 200 - {"data":{"secret":"JBSWY3DPEHPK3PXP","qrCodeUrl":"data:image/png;base64,iVBORw0KGgo..."}}
   * @responseBody 400 - {"message":"2FA already enabled"}
   */
  async generate({ auth, response, serialize }: HttpContext) {
    const user = auth.getUserOrFail()

    if (user.isTwoFactorEnabled) {
      return response.abort({ message: '2FA already enabled' }, 400)
    }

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

  /**
   * @enable
   * @summary Enable 2FA
   * @description Confirms the secret from /account/2fa/generate with a code from the authenticator app.
   * @requestBody <twoFactorCodeValidator>
   * @responseBody 200 - {"data":{"message":"2FA is now enabled"}}
   * @responseBody 400 - {"message":"2FA already enabled"}
   * @responseBody 401 - {"message":"Invalid 2FA code"}
   * @responseBody 422 - {"errors":[{"message":"The code field must be 6 characters long","rule":"fixedLength","field":"code"}]}
   */
  async enable({ auth, request, response, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { code } = await request.validateUsing(twoFactorCodeValidator)

    if (user.isTwoFactorEnabled) {
      return response.badRequest({ message: '2FA already enabled' }) // error code 400
    }

    if (!user.twoFactorSecret) {
      return response.badRequest({ message: '2FA secret not generated' })
    }

    const result = await verify({
      token: code,
      secret: user.twoFactorSecret,
    })

    if (!result.valid) {
      return response.unauthorized({ message: 'Invalid 2FA code' }) // 401
    }

    user.isTwoFactorEnabled = true
    await user.save()

    return serialize({
      message: '2FA is now enabled',
    })
  }
  /*
   * @disable
   * @summary Disable 2FA
   * @description Take secret auth 2FA and disable it.
   * @requestBody <twoFactorCodeValidator>
   * @responseBody 200 - {"data":{"message":"2FA is now disabled"}}
   * @responseBody 400 - {"message":"2FA not enabled"}
   * @responseBody 401 - {"message":"Invalid 2FA code"}
   * @responseBody 422 - {"errors":[{"message":"The code field must be 6 characters long","rule":"fixedLength","field":"code"}]}
   */

  async disable({ auth, request, response, serialize }: HttpContext) {
    const user = auth.getUserOrFail()

    if (!user.isTwoFactorEnabled) {
      return response.badRequest({ message: '2FA not enabled' })
    }

    const { code } = await request.validateUsing(twoFactorCodeValidator)

    if (!user.twoFactorSecret) {
      return response.badRequest({ message: '2FA secret not generated' })
    }

    const res = await verify({
      token: code,
      secret: user.twoFactorSecret,
    })
    if (!res.valid) {
      return response.unauthorized({ message: 'Invalid 2FA code' })
    }

    user.isTwoFactorEnabled = false
    user.twoFactorSecret = null
    await user.save()
    return serialize({
      message: '2FA is now disabled',
    })
  }
}
