import { GameSchema } from '#database/schema'
import { hasMany, hasOne } from '@adonisjs/lucid/orm'
import type { HasMany, HasOne } from '@adonisjs/lucid/types/relations'
import User from '#models/user'
import Room from '#models/room'

export default class Game extends GameSchema {
  @hasMany(() => User)
  declare users: HasMany<typeof User>
  @hasOne(() => Room)
  declare room: HasOne<typeof Room>
}
