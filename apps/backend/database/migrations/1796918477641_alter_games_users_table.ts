import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'games_users'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      //match outcome for finished games: WIN, LOSS, DRAW (null while active or cancelled) (Aerial - System Of A Down)
      table.string('result', 16).nullable()
      table.index(['user_id', 'result'])
    })

    //backfill existing finished games
    this.schema.raw(`
      UPDATE games_users
      SET result = CASE
        WHEN games.winner_id IS NULL THEN 'DRAW'
        WHEN games_users.user_id = games.winner_id THEN 'WIN'
        ELSE 'LOSS'
      END
      FROM games
      WHERE games_users.game_id = games.id
        AND games.status = 'FINISHED'
        AND games_users.result IS NULL
    `)
  }

  async down() {
    this.schema.alterTable(this.tableName, (table) => {
      table.dropIndex(['user_id', 'result'])
      table.dropColumn('result')
    })
  }
}
