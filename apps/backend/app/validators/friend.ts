import vine from '@vinejs/vine'

export const friendRequestValidator = vine.create({
  friendId: vine.number().positive().withoutDecimals(),
})

export const updateFriendRequestValidator = vine.create({
  action: vine.enum(['accepted', 'rejected'] as const),
})

export const friendIdParamValidator = vine.create({
  id: vine.number().positive().withoutDecimals(),
})

export const searchFriendValidator = vine.create({
  nickname: vine.string().trim().minLength(1),
})
