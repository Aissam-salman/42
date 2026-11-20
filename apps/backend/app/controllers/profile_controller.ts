import UserTransformer from '#transformers/user_transformer'
import { avatarValidator, updateProfileValidator, updatePasswordValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import { unlink } from 'node:fs/promises'
import hash from '@adonisjs/core/services/hash'
import User from '#models/user'

export default class ProfileController {
  async show({ auth, serialize }: HttpContext) {
    return serialize(UserTransformer.transform(auth.getUserOrFail()))
  }

  async uploadAvatar({ request, auth, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { avatar } = await request.validateUsing(avatarValidator)

    //delete old avatar if exists (banana)
    if (user.avatarUrl) {
      try {
        const cleanPath = user.avatarUrl.replace(/^\//, '')
        const oldFilePath = app.makePath('public', cleanPath)
        await unlink(oldFilePath)
      } catch (error) {}
    }

    await avatar.move(app.makePath('public/avatars'))
    user.avatarUrl = `/avatars/${avatar.fileName}`
    await user.save()

    return serialize(UserTransformer.transform(user))
  }

  async update({ request, auth, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const payload = await request.validateUsing(updateProfileValidator(user.id))

    if (payload.nickname !== undefined) {
      user.nickname = payload.nickname
    }

    await user.save()
    return serialize(UserTransformer.transform(user))
  }

  async updatePassword({ auth, request, response }: HttpContext) {
    const user = auth.user!
    const { currentPassword, newPassword } = await request.validateUsing(updatePasswordValidator)

    const isOldPassValid = await hash.verify(user.password, currentPassword)
    if (!isOldPassValid) {
      return response.badRequest({ message: 'Current password incorrect.' })
    }

    user.password = newPassword
    await user.save()

    await User.accessTokens.deleteAll(user)
    const token = await User.accessTokens.create(user)

    return response.ok({
      message: 'Password updated.',
      token: token.value!.release(),
    })
  }
}
