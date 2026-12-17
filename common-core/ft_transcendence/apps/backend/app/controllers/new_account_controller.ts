import User from '#models/user'
import { signupValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import UserTransformer from '#transformers/user_transformer'
import app from '@adonisjs/core/services/app'
import { AVATAR_DIR, AVATAR_URL_PREFIX } from '#services/avatar_storage'

export default class NewAccountController {
  /**
   * @store
   * @summary Create an account
   * @description Returns the new user and a full-access token. Send as multipart/form-data to include an optional avatar (jpg/png, max 12mb).
   * @requestFormDataBody {"nickname":{"type":"string","required":"true"},"email":{"type":"string","format":"email","required":"true"},"password":{"type":"string","format":"password","required":"true"},"passwordConfirmation":{"type":"string","format":"password","required":"true"},"avatar":{"type":"string","format":"binary"}}
   * @responseBody 200 - {"data":{"user":{"id":1,"nickname":"neo42","email":"neo@42.fr","avatarUrl":"/uploads/avatars/default-avatar.png","initials":"NE","createdAt":"2026-11-20T10:00:00.000+00:00","updatedAt":"2026-11-20T10:00:00.000+00:00"},"token":"oat_MQ.xxxxx"}}
   * @responseBody 422 - {"errors":[{"message":"The email has already been taken","rule":"database.unique","field":"email"}]}
   */
  async store({ request, serialize }: HttpContext) {
    const { nickname, email, password, avatar } = await request.validateUsing(signupValidator)

    let avatarUrl = null

    if (avatar) {
      await avatar.move(app.makePath(AVATAR_DIR))
      avatarUrl = `${AVATAR_URL_PREFIX}/${avatar.fileName}`
    }

    const user = await User.create({ nickname, email, password, avatarUrl })
    const token = await User.accessTokens.create(user)

    return serialize({
      user: UserTransformer.transform(user),
      token: token.value!.release(),
    })
  }
}
