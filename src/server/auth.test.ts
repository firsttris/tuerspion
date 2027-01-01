import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { type Db, openDb } from '~/db/client'
import { createAuth, personOf } from './auth'

const CODE = 'abc123'
const PASSWORD = 'correct horse battery'
const cleanups: (() => void)[] = []
afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup()
})

const start = () => {
  const dir = mkdtempSync(join(tmpdir(), 'tuerspion-'))
  const db: Db = openDb(join(dir, 'test.db'))
  cleanups.push(() => {
    db.$client.close()
    rmSync(dir, { recursive: true })
  })
  return { db, auth: createAuth({ db, setupCode: CODE }) }
}

const get = (path: string, headers: Record<string, string> = { accept: 'text/html' }) =>
  new Request(`http://door.test${path}`, { headers })

const post = (path: string, fields: Record<string, string>, headers = {}) =>
  new Request(`http://door.test${path}`, {
    method: 'POST',
    body: new URLSearchParams(fields),
    headers: { origin: 'http://door.test', host: 'door.test', ...headers },
  })

const setup = { code: CODE, name: 'Ada', password: PASSWORD }

describe('createAuth', () => {
  it('leads to the setup until there is an account', async () => {
    const { auth } = start()
    expect((await auth(get('/')))?.headers.get('location')).toBe('/setup')
    expect(await auth(get('/setup'))).toBeNull()
    expect((await auth(get('/api/live', {})))?.status).toBe(401)
  })

  it('creates the first account only with the code, and only once', async () => {
    const { auth, db } = start()
    const wrong = await auth(post('/auth/setup', { ...setup, code: 'guess' }))
    expect(wrong?.headers.get('location')).toBe('/setup?error=wrong')
    const done = await auth(post('/auth/setup', setup))
    const cookie = done?.headers.get('set-cookie')?.split(';')[0] ?? ''
    expect(personOf(db, get('/', { cookie }))).toMatchObject({ name: 'Ada' })
    const again = await auth(post('/auth/setup', { ...setup, name: 'Eve' }))
    expect(again?.headers.get('location')).toBe('/login')
  })

  it('signs in, lets the session pass and ends it', async () => {
    const { auth } = start()
    await auth(post('/auth/setup', setup))
    expect((await auth(get('/')))?.headers.get('location')).toBe('/login')
    const answer = await auth(post('/auth/login', { name: 'Ada', password: PASSWORD }))
    const cookie = answer?.headers.get('set-cookie')?.split(';')[0] ?? ''
    expect(await auth(get('/', { cookie, accept: 'text/html' }))).toBeNull()
    await auth(post('/auth/logout', {}, { cookie }))
    expect((await auth(get('/', { cookie, accept: 'text/html' })))?.status).toBe(303)
  })

  it('stops guessing after five attempts, even with the right password', async () => {
    const { auth } = start()
    await auth(post('/auth/setup', setup))
    for (let i = 0; i < 5; i += 1) await auth(post('/auth/login', { name: 'Ada', password: 'no' }))
    const answer = await auth(post('/auth/login', { name: 'Ada', password: PASSWORD }))
    expect(answer?.headers.get('location')).toBe('/login?error=throttled')
  })

  it('refuses another site', async () => {
    const { auth } = start()
    const answer = await auth(post('/auth/setup', setup, { origin: 'http://evil.test' }))
    expect(answer?.status).toBe(403)
  })
})
