import { RoomSchema } from '#database/schema'
import { hasOne, hasMany } from '@adonisjs/lucid/orm'
import type { HasOne, HasMany } from '@adonisjs/lucid/types/relations'
import Game from '#models/game'
import Message from '#models/message'

export default class Room extends RoomSchema {
  @hasOne(() => Game)
  declare game: HasOne<typeof Game>
  @hasMany(() => Message)
  declare messages: HasMany<typeof Message>
}
