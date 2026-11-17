import { UserSchema } from '#database/schema'
import hash from '@adonisjs/core/services/hash'
import { compose } from '@adonisjs/core/helpers'
import { withAuthFinder } from '@adonisjs/auth/mixins/lucid'
import { type AccessToken, DbAccessTokensProvider } from '@adonisjs/auth/access_tokens'
import { column } from '@adonisjs/lucid/orm'

export default class User extends compose(UserSchema, withAuthFinder(hash)) {
  static accessTokens = DbAccessTokensProvider.forModel(User)
  declare currentAccessToken?: AccessToken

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
