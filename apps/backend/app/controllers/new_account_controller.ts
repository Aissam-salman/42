import User from '#models/user'
import { signupValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import UserTransformer from '#transformers/user_transformer'
import app from '@adonisjs/core/services/app'

export default class NewAccountController {
  async store({ request, serialize }: HttpContext) {
    const { nickname, email, password, avatar } = await request.validateUsing(signupValidator)

    let avatarUrl = null

    if (avatar) {
      await avatar.move(app.makePath('public/avatars'))
      avatarUrl = `/avatars/${avatar.fileName}`
    }

    const user = await User.create({ nickname, email, password, avatarUrl })
    const token = await User.accessTokens.create(user)

    return serialize({
      user: UserTransformer.transform(user),
      token: token.value!.release(),
    })
  }
}
