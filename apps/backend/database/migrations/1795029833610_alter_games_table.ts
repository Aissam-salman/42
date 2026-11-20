import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  async up() {
    this.schema.alterTable('games', (table) => {
      //lobby state WAITING IN_PROGRESS FINISHED CANCELLED
      table.string('status', 20).notNullable().defaultTo('WAITING')
      table
        .integer('host_id')
        .unsigned()
        .references('id')
        .inTable('users')
        .onDelete('SET NULL')
        .nullable()
      table.boolean('is_private').notNullable().defaultTo(false)

      table.integer('min_players').notNullable().defaultTo(2)
      table.integer('max_players').notNullable().defaultTo(4)

      table.string('invite_code', 32).unique().nullable()
      table.timestamp('invite_expires_at').nullable()

      //turn and victory tracking
      table
        .integer('current_turn_user_id')
        .unsigned()
        .references('id')
        .inTable('users')
        .onDelete('SET NULL')
        .nullable()
      table
        .integer('winner_id')
        .unsigned()
        .references('id')
        .inTable('users')
        .onDelete('SET NULL')
        .nullable()

      //sync
      table.integer('state_version').notNullable().defaultTo(0)

      table.timestamp('started_at').nullable()
      table.timestamp('finished_at').nullable()
    })

    this.schema.alterTable('games_users', (table) => {
      table.integer('turn_order').nullable()

      //player state JOINED READY PLAYING DISCONNECTED LEFT
      table.string('player_status', 20).notNullable().defaultTo('JOINED')
      table.timestamp('disconnected_at').nullable()
    })
  }

  async down() {
    this.schema.alterTable('games_users', (table) => {
      table.dropColumn('disconnected_at')
      table.dropColumn('player_status')
      table.dropColumn('turn_order')
    })

    this.schema.alterTable('games', (table) => {
      table.dropColumn('state_version')
      table.dropColumn('winner_id')
      table.dropColumn('current_turn_user_id')
      table.dropColumn('invite_expires_at')
      table.dropColumn('invite_code')
      table.dropColumn('max_players')
      table.dropColumn('min_players')
      table.dropColumn('is_private')
      table.dropColumn('host_id')
      table.dropColumn('status')
    })
  }
}
