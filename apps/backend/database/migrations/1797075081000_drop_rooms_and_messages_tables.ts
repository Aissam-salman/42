import { BaseSchema } from '@adonisjs/lucid/schema'

// The in-game chat is not stored, so these tables were never used
export default class extends BaseSchema {
  async up() {
    // messages references rooms: drop it first
    this.schema.dropTable('messages')
    this.schema.dropTable('rooms')
  }

  async down() {
    this.schema.createTable('rooms', (table) => {
      table.increments('id')
      table.integer('game_id').unsigned().references('id').inTable('games').onDelete('CASCADE')
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
    this.schema.createTable('messages', (table) => {
      table.increments('id')
      table.integer('room_id').unsigned().references('id').inTable('rooms').onDelete('CASCADE')
      table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE')
      table.text('content').notNullable()
      table.timestamp('created_at')
      table.timestamp('updated_at')
    })
  }
}
