import { desc, eq, lt } from 'drizzle-orm'
import type { DoorAction } from '~/core/door'
import type { Db } from './client'
import { activity, sessions, settings, users } from './schema'

export type Activity = {
  id: number
  at: number
  kind: 'ring' | DoorAction
  ok: boolean
  person: string | null
}

const KEEP_MS = 365 * 86_400_000

export const addActivity = (db: Db, entry: Omit<Activity, 'id'>) => {
  db.insert(activity).values(entry).run()
  db.delete(activity)
    .where(lt(activity.at, entry.at - KEEP_MS))
    .run()
}

export const recentActivity = (db: Db, limit: number): Activity[] =>
  db.select().from(activity).orderBy(desc(activity.id)).limit(limit).all()

export const hasUsers = (db: Db) => db.select({ id: users.id }).from(users).get() !== undefined

export const listUsers = (db: Db) =>
  db.select({ id: users.id, name: users.name }).from(users).orderBy(users.name).all()

export const findUser = (db: Db, name: string) =>
  db.select().from(users).where(eq(users.name, name)).get()

export const addUser = (db: Db, name: string, passwordHash: string) =>
  db.insert(users).values({ name, passwordHash }).returning({ id: users.id }).get().id

export const addSession = (
  db: Db,
  session: { tokenHash: string; userId: number; expiresAt: number },
  now: number,
) => {
  db.delete(sessions).where(lt(sessions.expiresAt, now)).run()
  db.insert(sessions).values(session).run()
}

export const sessionUser = (db: Db, tokenHash: string, now: number) => {
  const row = db
    .select({ id: users.id, name: users.name, expiresAt: sessions.expiresAt })
    .from(sessions)
    .innerJoin(users, eq(users.id, sessions.userId))
    .where(eq(sessions.tokenHash, tokenHash))
    .get()
  return row && row.expiresAt > now ? { id: row.id, name: row.name } : null
}

export const deleteSession = (db: Db, tokenHash: string) =>
  db.delete(sessions).where(eq(sessions.tokenHash, tokenHash)).run()

export const getSetting = (db: Db, key: string) =>
  db.select().from(settings).where(eq(settings.key, key)).get()?.value

export const setSetting = (db: Db, key: string, value: string) =>
  db
    .insert(settings)
    .values({ key, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } })
    .run()
