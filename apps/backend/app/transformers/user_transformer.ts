import type User from '#models/user'
import { BaseTransformer } from '@adonisjs/core/transformers'
import env from '#start/env'

export default class UserTransformer extends BaseTransformer<User> {
  toObject() {
    const data = this.pick(this.resource, [
      'id',
      'nickname',
      'email',
      'avatarUrl',
      'createdAt',
      'updatedAt',
      'initials',
      'isTwoFactorEnabled',
    ])

    const appUrl = env.get('APP_URL') as string

    if (data.avatarUrl) {
      data.avatarUrl = `${appUrl}${data.avatarUrl}`
    } else {
      data.avatarUrl = `${appUrl}/uploads/avatars/default-avatar.png`
    }
    return data
  }
}
