import vine from '@vinejs/vine'
import { MAX_ID } from '../constants/database.ts'

const id = () => vine.number().positive().withoutDecimals().max(MAX_ID)

export const friendRequestValidator = vine.create({
  friendId: id(),
})

// params and body in one validator: Tuyau infers the request type from a single validateUsing
export const updateFriendRequestValidator = vine.create({
  action: vine.enum(['accepted', 'rejected'] as const),
  params: vine.object({
    id: id(),
  }),
})

// Route param under `params`, so Tuyau does not expect it in the request body
export const friendIdParamValidator = vine.create({
  params: vine.object({
    id: id(),
  }),
})

export const searchFriendValidator = vine.create({
  nickname: vine.string().trim().minLength(1),
})
