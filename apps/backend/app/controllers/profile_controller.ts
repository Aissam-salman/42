import UserTransformer from '#transformers/user_transformer'
import { avatarValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import { unlink } from 'node:fs/promises'

export default class ProfileController {
  async show({ auth, serialize }: HttpContext) {
    return serialize(UserTransformer.transform(auth.getUserOrFail()))
  }

  async uploadAvatar({ request, auth, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { avatar } = await request.validateUsing(avatarValidator)

    //delete old avatar if exists (banana)
    console.log(`[DEBUG] Request received! Current avatar in DB is: ${user.avatarUrl}`)
    if (user.avatarUrl) {
      try {
        const cleanPath = user.avatarUrl.replace(/^\//, '')
        const oldFilePath = app.makePath('public', cleanPath)
        console.log(`[DEBUG] Sufully deleted!`)
        await unlink(oldFilePath)
        console.log(`[DEBUG] Successfully deleted!`)
      } catch (error) {
        console.error(`[DEBUG] Deletion failed for ${user.avatarUrl}:`, error)
      }
    }

    await avatar.move(app.makePath('public/avatars'))
    user.avatarUrl = `/avatars/${avatar.fileName}`
    await user.save()

    return serialize(UserTransformer.transform(user))
  }
}
