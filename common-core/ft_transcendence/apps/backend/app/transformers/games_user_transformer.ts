import { BaseTransformer } from '@adonisjs/core/transformers'
import type GamesUser from '#models/games_user'
import { DEFAULT_AVATAR_URL } from '#services/avatar_storage'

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

    return {
      ...base,
      user: user
        ? {
            id: user.id,
            nickname: user.nickname,
            initials: user.initials,
            avatarUrl: user.avatarUrl ?? DEFAULT_AVATAR_URL,
          }
        : undefined,
    }
  }
}
