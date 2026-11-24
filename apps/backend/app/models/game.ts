import { GameSchema } from '#database/schema'
import { belongsTo, hasMany, hasOne } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany, HasOne } from '@adonisjs/lucid/types/relations'
import User from '#models/user'
import GamesUser from '#models/games_user'
import Room from '#models/room'

export default class Game extends GameSchema {
  @belongsTo(() => User, { foreignKey: 'hostId' })
  declare host: BelongsTo<typeof User>

  @belongsTo(() => User, { foreignKey: 'currentTurnUserId' })
  declare currentTurnUser: BelongsTo<typeof User>

  @belongsTo(() => User, { foreignKey: 'winnerId' })
  declare winner: BelongsTo<typeof User>

  @hasMany(() => GamesUser, { foreignKey: 'gameId' })
  declare players: HasMany<typeof GamesUser>

  @hasOne(() => Room, { foreignKey: 'gameId' })
  declare room: HasOne<typeof Room>
}
