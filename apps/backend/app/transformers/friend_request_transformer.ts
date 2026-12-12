import { BaseTransformer } from '@adonisjs/core/transformers'
import type User from '#models/user'
import FriendTransformer from '#transformers/friend_transformer'

type FriendRequest = {
  id: number
  user: User
}

export default class FriendRequestTransformer extends BaseTransformer<FriendRequest> {
  toObject() {
    return {
      id: this.resource.id,
      user: FriendTransformer.transform(this.resource.user),
    }
  }
}
