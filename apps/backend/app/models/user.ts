import { UserSchema } from '#database/schema'
import hash from '@adonisjs/core/services/hash'
import { compose } from '@adonisjs/core/helpers'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { type AccessToken, DbAccessTokensProvider } from '@adonisjs/auth/access_tokens'
import { hasOne, hasMany } from '@adonisjs/lucid/orm'
import type { HasOne, HasMany } from '@adonisjs/lucid/types/relations'
import Game from '#models/game'
import { column } from '@adonisjs/lucid/orm'

export default class User extends compose(UserSchema, withAuthFinder(hash)) {
  static accessTokens = DbAccessTokensProvider.forModel(User)
  // @no-swagger (AccessToken is not a model, the $ref would be unresolvable)
  declare currentAccessToken?: AccessToken

  @hasOne(() => Game)
  declare game: HasOne<typeof Game>

  @hasMany(() => User)
  declare friends: HasMany<typeof User>
  @column()
  declare twoFactorSecret: string | null

  @column()
  declare isTwoFactorEnabled: boolean

  get initials() {
    return this.nickname
      ? this.nickname.substring(0, 2).toUpperCase()
      : this.email.substring(0, 2).toUpperCase()
  }
}
