import { BaseTransformer } from '@adonisjs/core/transformers'
import type GamesUser from '#models/games_user'
import env from '#start/env'

export default class GamesUserTransformer extends BaseTransformer<GamesUser> {
  toObject() {
    const base = this.pick(this.resource, [
      'id',
      'gameId',
      'userId',
      'score',
      'turnOrder',
      'playerStatus',
      'disconnectedAt',
      'createdAt',
      'updatedAt',
    ])

    const user = this.resource.user
    const appUrl = env.get('APP_URL') as string

    return {
      ...base,
      user: user
        ? {
            id: user.id,
            nickname: user.nickname,
            initials: user.initials,
            avatarUrl: user.avatarUrl
              ? `${appUrl}${user.avatarUrl}`
              : `${appUrl}/uploads/avatars/default-avatar.png`,
          }
        : undefined,
    }
  }
}
