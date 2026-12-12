import { GameSchema } from '#database/schema'
import { belongsTo, hasMany } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasMany } from '@adonisjs/lucid/types/relations'
import User from '#models/user'
import GamesUser from '#models/games_user'

export default class Game extends GameSchema {
  @belongsTo(() => User, { foreignKey: 'hostId' })
  declare host: BelongsTo<typeof User>

  @belongsTo(() => User, { foreignKey: 'currentTurnUserId' })
  declare currentTurnUser: BelongsTo<typeof User>

  @belongsTo(() => User, { foreignKey: 'winnerId' })
  declare winner: BelongsTo<typeof User>

  @hasMany(() => GamesUser, { foreignKey: 'gameId' })
  declare players: HasMany<typeof GamesUser>
}
