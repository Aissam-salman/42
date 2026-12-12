import type { HttpContext } from '@adonisjs/core/http'
import db from '@adonisjs/lucid/services/db'
import User from '#models/user'
import FriendTransformer from '#transformers/friend_transformer'
import {
  friendRequestValidator,
  updateFriendRequestValidator,
  friendIdParamValidator,
  searchFriendValidator,
} from '#validators/friend'
import FriendRequestTransformer from '#transformers/friend_request_transformer'
import realtime from '#services/realtime'

export default class FriendsController {
  /**
   * Access authenticated connected user and return all friends of the user
   * @param auth
   * @param serialize
   */
  async index({ auth, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const friends = await db
      .from('friends')
      .where((query) => {
        query.where('user_id', user.id).orWhere('friend_id', user.id)
      })
      .where('status', 'accepted')
    const friendIds = friends.map((friend) =>
      friend.user_id === user.id ? friend.friend_id : friend.user_id
    )
    const users = await User.query().whereIn('id', friendIds)
    return serialize({
      friends: FriendTransformer.transform(users),
      onlineIds: users.filter((friend) => realtime.isOnline(friend.id)).map((friend) => friend.id),
    })
  }

  /**
   * Handle form submission for the create action, send friend request to another user
   * @param request
   * @param auth
   * @param serialize
   */
  async store({ auth, request, response }: HttpContext) {
    const user = auth.getUserOrFail()

    const { friendId } = await request.validateUsing(friendRequestValidator)
    if (friendId === user.id) {
      return response.badRequest({ message: 'You cannot send a friend request to yourself.' })
    }

    const friend = await User.find(friendId)
    if (!friend) {
      return response.notFound({ message: 'User not found.' })
    }

    const existingFriendship = await db
      .from('friends')
      .where((query) => {
        query.where('user_id', user.id).orWhere('friend_id', user.id)
      })
      .andWhere((query) => {
        query.where('user_id', friendId).orWhere('friend_id', friendId)
      })
      .first()

    if (existingFriendship) {
      return response.conflict({
        message: 'Friend request already exists or you are already friends.',
      })
    }

    await db.table('friends').insert({
      user_id: user.id,
      friend_id: friendId,
      status: 'pending',
    })

    return response.created({ message: 'Friend request sent.' })
  }

  /**
   * Access authenticated connected user and return all incoming friend requests of the user
   * @param auth
   * @param serialize
   */
  async incoming({ auth, serialize }: HttpContext) {
    const user = auth.getUserOrFail()

    const requests = await db
      .from('friends')
      .where('friend_id', user.id)
      .andWhere('status', 'pending')

    const senderIds = requests.map((request) => request.user_id)

    const users = await User.query().whereIn('id', senderIds)

    const friendRequests = requests.map((request) => ({
      id: request.id,
      user: users.find((sender) => sender.id === request.user_id)!,
    }))

    return serialize({
      requests: FriendRequestTransformer.transform(friendRequests),
    })
  }

  /**
   * Handle form submission for the update action, accept or reject a friend request
   * @param auth
   * @param params
   * @param request
   * @param response
   */
  async update({ auth, params, request, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const { action } = await request.validateUsing(updateFriendRequestValidator)

    const friendship = await db
      .from('friends')
      .where('id', params.id)
      .where('friend_id', user.id)
      .where('status', 'pending')
      .first()

    if (!friendship) {
      return response.notFound({ message: 'Friend request not found.' })
    }

    if (action === 'rejected') {
      await db.from('friends').where('id', params.id).delete()
      return response.ok({ message: 'Friend request rejected.' })
    }

    await db.from('friends').where('id', params.id).update({ status: 'accepted' })

    return response.ok({ message: 'Friend request accepted.' })
  }

  /**
   * Handle form submission for the destroy action, delete a friend or cancel a friend request
   * @param auth
   * @param params
   * @param response
   */
  async destroy({ auth, request, response }: HttpContext) {
    const user = auth.getUserOrFail()
    const {
      params: { id },
    } = await request.validateUsing(friendIdParamValidator)

    const friendship = await db
      .from('friends')
      .where((query) => {
        query
          .where({ user_id: user.id, friend_id: id })
          .orWhere({ user_id: id, friend_id: user.id })
      })
      .first()

    if (!friendship) {
      return response.notFound({ message: 'Friendship not found.' })
    }

    if (friendship.status === 'pending' && Number(friendship.user_id) !== Number(user.id)) {
      return response.forbidden({
        message: 'You cannot cancel a friend request sent by another user.',
      })
    }

    await db.from('friends').where('id', friendship.id).delete()

    return response.ok({ message: 'Friendship deleted.' })
  }

  /**
   * Search for users by nickname, excluding the authenticated user
   * @param auth
   * @param request
   * @param serialize
   */
  async search({ auth, request, serialize }: HttpContext) {
    const user = auth.getUserOrFail()
    const { nickname } = await request.validateUsing(searchFriendValidator)

    const users = await User.query().whereILike('nickname', `%${nickname}%`).whereNot('id', user.id)

    return serialize({
      users: FriendTransformer.transform(users),
    })
  }
}
