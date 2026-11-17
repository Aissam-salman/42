import { CardSchema } from '#database/schema'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import Family from '#models/family'
import { belongsTo } from '@adonisjs/lucid/orm'
import { hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import Game from '#models/game'

export default class Card extends CardSchema {
  @belongsTo(() => Family)
  declare family: BelongsTo<typeof Family>
  @hasMany(() => Game)
  declare games: HasMany<typeof Game>
}
