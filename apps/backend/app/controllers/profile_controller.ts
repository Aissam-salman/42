import UserTransformer from '#transformers/user_transformer'
import { avatarValidator, updateProfileValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import { unlink } from 'node:fs/promises'
import hash from '@adonisjs/core/services/hash'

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
    const { currentPassword, newPassword, newPasswordConf } = request.only([
      'currentPassword',
      'newPassword',
      'newPasswordConf',
    ])

    if (!currentPassword || !newPassword || !newPasswordConf) {
      return response.badRequest({ message: 'Provide all fields.' })
    }
    if (newPassword !== newPasswordConf) {
      return response.badRequest({ message: 'Passwords dont match.' })
    }

    const isOldPassValid = await hash.verify(user.password, currentPassword)
    if (!isOldPassValid) {
      return response.badRequest({ message: 'Current password incorrect.' })
    }

    user.password = newPassword
    await user.save()

    return response.ok({ message: 'Password updated.' })
  }
}
