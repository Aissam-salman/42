import type User from '#models/user'
import { BaseTransformer } from '@adonisjs/core/transformers'
import { DEFAULT_AVATAR_URL } from '#services/avatar_storage'

export default class FriendTransformer extends BaseTransformer<User> {
  toObject() {
    const data = this.pick(this.resource, [
      'id',
      'nickname',
      'avatarUrl',
      'createdAt',
      'updatedAt',
      'initials',
    ])

    // A path, not a full URL: the client knows which origin serves the backend
    data.avatarUrl = data.avatarUrl ?? DEFAULT_AVATAR_URL
    return data
  }
}
