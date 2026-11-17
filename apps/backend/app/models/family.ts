import { FamilySchema } from '#database/schema'
import { hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import Card from '#models/card'

export default class Family extends FamilySchema {
  @hasMany(() => Card)
  declare cards: HasMany<typeof Card>
}
