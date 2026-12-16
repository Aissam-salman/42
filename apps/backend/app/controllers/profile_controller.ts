import UserTransformer from '#transformers/user_transformer'
import { avatarValidator, updateProfileValidator, updatePasswordValidator } from '#validators/user'
import type { HttpContext } from '@adonisjs/core/http'
import app from '@adonisjs/core/services/app'
import { AVATAR_DIR, AVATAR_URL_PREFIX } from '#services/avatar_storage'
import { getUserStats } from '#services/user_stats_service'
import { unlink } from 'node:fs/promises'
import hash from '@adonisjs/core/services/hash'
import User from '#models/user'

export default class ProfileController {
  /**
   * @show
   * @summary Get the current user
   * @responseBody 200 - {"data":{"id":1,"nickname":"neo42","email":"neo@42.fr","avatarUrl":"http://localhost:3333/avatars/abc.png","initials":"NE","createdAt":"2026-11-20T10:00:00.000+00:00","updatedAt":"2026-11-20T10:00:00.000+00:00"}}
   */
  async show({ auth, serialize }: HttpContext) {
    return serialize(UserTransformer.transform(auth.getUserOrFail()))
  }

  /**
   * @stats
   * @summary Get the current user's match stats, recent history, and global leaderboard
   * @description Returns total matches, wins, losses, draws, the 3 most recent finished matches (newest first), and the global top 3 leaderboard by wins (plus the current user if ranked outside top 3). Nullable: history[].startedAt, history[].finishedAt, history[].opponent.
   * @responseBody 200 - {"data":{"matches":10,"wins":6,"losses":3,"draws":1,"history":[{"gameId":42,"startedAt":"2026-11-22T10:05:00.000Z","finishedAt":"2026-11-22T10:15:00.000Z","result":"WIN","opponent":{"id":2,"nickname":"trinity","initials":"TR","avatarUrl":"/uploads/avatars/default-avatar.png"}}],"leaderboard":[{"rank":1,"id":1,"nickname":"neo42","initials":"NE","avatarUrl":"/uploads/avatars/default-avatar.png","matches":10,"wins":6,"losses":3,"draws":1}]}}
   */
  async stats({ auth, serialize }: HttpContext) {
    return serialize(await getUserStats(auth.getUserOrFail().id))
  }

  /**
   * @uploadAvatar
   * @summary Upload a new avatar
   * @description multipart/form-data, jpg/png, max 12mb. The previous avatar file is deleted.
   * @requestFormDataBody {"avatar":{"type":"string","format":"binary"}}
   * @responseBody 200 - {"data":{"id":1,"nickname":"neo42","email":"neo@42.fr","avatarUrl":"http://localhost:3333/avatars/abc.png","initials":"NE","createdAt":"2026-11-20T10:00:00.000+00:00","updatedAt":"2026-11-20T10:00:00.000+00:00"}}
   * @responseBody 422 - {"errors":[{"message":"The avatar field must be defined","rule":"required","field":"avatar"}]}
   */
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

    await avatar.move(app.makePath(AVATAR_DIR))
    user.avatarUrl = `${AVATAR_URL_PREFIX}/${avatar.fileName}`
    await user.save()

    return serialize(UserTransformer.transform(user))
  }

  /**
   * @update
   * @summary Update the profile
   * @description All fields are optional. nickname: 3-20 alphanumeric chars, unique.
   * @requestBody <updateProfileValidator>
   * @responseBody 200 - {"data":{"id":1,"nickname":"neo42","email":"neo@42.fr","avatarUrl":"http://localhost:3333/avatars/abc.png","initials":"NE","createdAt":"2026-11-20T10:00:00.000+00:00","updatedAt":"2026-11-20T10:00:00.000+00:00"}}
   * @responseBody 422 - {"errors":[{"message":"The nickname has already been taken","rule":"database.unique","field":"nickname"}]}
   */
  async update({ request, auth, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const payload = await request.validateUsing(updateProfileValidator, {
      meta: { userId: user.id },
    })

    if (payload.nickname !== undefined) {
      user.nickname = payload.nickname
    }

    await user.save()
    return serialize(UserTransformer.transform(user))
  }

  /**
   * @updatePassword
   * @summary Change the password
   * @description Revokes every token of the user and returns a new one: replace the stored token on the client.
   * @requestBody <updatePasswordValidator>
   * @responseBody 200 - {"data":{"message":"Password updated","token":"oat_MQ.xxxxx"}}
   * @responseBody 400 - {"message":"Current password incorrect"}
   * @responseBody 422 - {"errors":[{"message":"The newPasswordConf field and newPassword field must be the same","rule":"sameAs","field":"newPasswordConf"}]}
   */
  async updatePassword({ auth, request, response, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { currentPassword, newPassword } = await request.validateUsing(updatePasswordValidator)

    const isOldPassValid = await hash.verify(user.password, currentPassword)
    if (!isOldPassValid) {
      return response.badRequest({ message: 'Current password incorrect' })
    }

    user.password = newPassword
    await user.save()

    await User.accessTokens.deleteAll(user)
    const token = await User.accessTokens.create(user)

    return serialize({
      message: 'Password updated',
      token: token.value!.release(),
    })
  }

  /**
   * @destroy
   * @summary Delete the account
   * @description Deletes the current user and revokes every token. Friends, messages and game participations are deleted; games keep their row with the user set to null. Irreversible: clear the stored token on the client.
   * @responseBody 200 - {"data":{"message":"User deleted"}}
   */
  async destroy({ auth, serialize }: HttpContext) {
    // TODO: require the current password before deleting (like updatePassword), then document the 400
    const user = auth.getUserOrFail()

    // TODO: unlink the avatar file from public/, unless it is the shared default avatar
    await user.delete()

    return serialize({
      message: 'User deleted',
    })
  }
}
