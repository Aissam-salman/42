import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'users'

  /**
   * create_users_table was edited after it already ran in prod
   * (full_name replaced by nickname). Databases created before that
   * edit still have full_name: replace it with nickname there.
   * Existing accounts are test accounts, so they are wiped since
   * nickname is required and unique. No-op on fresh databases.
   */
  async up() {
    this.schema.raw(`
      DO $$
      BEGIN
        IF EXISTS (
          SELECT 1 FROM information_schema.columns
          WHERE table_schema = current_schema()
            AND table_name = '${this.tableName}'
            AND column_name = 'full_name'
        ) THEN
          TRUNCATE TABLE ${this.tableName} CASCADE;
          ALTER TABLE ${this.tableName} DROP COLUMN full_name;
          ALTER TABLE ${this.tableName} ADD COLUMN nickname varchar(255) NOT NULL UNIQUE;
        END IF;
      END $$;
    `)
  }

  /**
   * Nothing to undo: create_users_table already defines nickname.
   */
  async down() {}
}
