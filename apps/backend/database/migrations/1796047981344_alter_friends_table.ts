import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'friends'

  async up() {
    this.schema.alterTable(this.tableName, (table) => {
      table.string('status').notNullable().defaultTo('pending')
    })
    this.schema.raw(`
    ALTER TABLE friends
    ALTER COLUMN user_id SET NOT NULL,
    ALTER COLUMN friend_id SET NOT NULL
  `)

    this.schema.raw(`
    ALTER TABLE friends
    ADD CONSTRAINT friends_no_self_friend
    CHECK (user_id <> friend_id)
  `)
  }

  async down() {
    this.schema.raw(`
    ALTER TABLE friends
    DROP CONSTRAINT IF EXISTS friends_no_self_friend
  `)

    this.schema.raw(`
    ALTER TABLE friends
    ALTER COLUMN user_id DROP NOT NULL,
    ALTER COLUMN friend_id DROP NOT NULL
  `)
    this.schema.alterTable(this.tableName, (table) => {
      table.dropColumn('status')
    })
  }
}
