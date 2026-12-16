import vine from '@vinejs/vine'
import { MAX_ID } from '../constants/database.ts'
import { LOBBY_LIMITS } from '../constants/game.ts'
import type { FieldContext } from '@vinejs/vine/types'

const maxAtLeastMin = vine.createRule(
  (value: unknown, _options: undefined, field: FieldContext) => {
    if (typeof value !== 'number') {
      return
    }

    const rawMin = field.parent.minPlayers
    const minPlayers = rawMin === undefined ? LOBBY_LIMITS.MIN_PLAYERS : Number(rawMin)

    if (!Number.isNaN(minPlayers) && value < minPlayers) {
      field.report(
        'The {{ field }} field must be greater than or equal to minPlayers',
        'maxAtLeastMin',
        field
      )
    }
  }
)

export const createGameValidator = vine.create({
  isPrivate: vine.boolean().optional(),
  minPlayers: vine
    .number()
    .withoutDecimals()
    .range([LOBBY_LIMITS.MIN_PLAYERS, LOBBY_LIMITS.MAX_PLAYERS])
    .optional(),
  maxPlayers: vine
    .number()
    .withoutDecimals()
    .range([LOBBY_LIMITS.MIN_PLAYERS, LOBBY_LIMITS.MAX_PLAYERS])
    .use(maxAtLeastMin())
    .optional(),
})

export const gameIdParamValidator = vine.create({
  params: vine.object({
    id: vine.number().withoutDecimals().positive().max(MAX_ID),
  }),
})

export const joinGameValidator = vine.create({
  inviteCode: vine.string().trim().minLength(1).maxLength(32),
})

// params and body in one validator: Tuyau infers the request type from a single validateUsing
export const setReadyValidator = vine.create({
  ready: vine.boolean(),
  params: vine.object({
    id: vine.number().withoutDecimals().positive().max(MAX_ID),
  }),
})
