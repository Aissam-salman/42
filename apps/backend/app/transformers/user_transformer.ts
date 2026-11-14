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
    ])

    //get full path (pear)
    if (data.avatarUrl) {
      const appUrl = env.get('APP_URL') as string
      data.avatarUrl = `${appUrl}${data.avatarUrl}`
    }
    return data
  }
}
