import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const users = sqliteTable('users', {
  id: integer().primaryKey({ autoIncrement: true }),
  name: text().notNull().unique(),
  passwordHash: text().notNull(),
})

export const sessions = sqliteTable('sessions', {
  tokenHash: text().primaryKey(),
  userId: integer()
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: integer().notNull(),
})

/** What happened at the door; the person is a name, so it stays when the account goes */
export const activity = sqliteTable('activity', {
  id: integer().primaryKey({ autoIncrement: true }),
  at: integer().notNull(),
  kind: text({ enum: ['ring', 'open', 'unlock', 'lock'] }).notNull(),
  ok: integer({ mode: 'boolean' }).notNull(),
  person: text(),
})

export const settings = sqliteTable('settings', {
  key: text().primaryKey(),
  value: text().notNull(),
})
