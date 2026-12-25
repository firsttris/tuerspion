// The sign-in: one account per person, so the log can say who opened the door.
import '@tanstack/react-start/server-only'
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import {
  clearedSessionCookie,
  clientOf,
  isHttps,
  isSameOrigin,
  parseCookies,
  passwordProblem,
  pruneFailures,
  recordFailure,
  SESSION_COOKIE,
  SESSION_DAYS,
  safeRedirect,
  sessionCookie,
  throttled,
} from '~/core/auth'
import type { Db } from '~/db/client'
import { addSession, addUser, deleteSession, findUser, hasUsers, sessionUser } from '~/db/store'

export type Person = { id: number; name: string }

const PUBLIC = [
  /^\/login$/,
  /^\/healthz$/,
  /^\/favicon\.svg$/,
  /^\/manifest\.webmanifest$/,
  /^\/assets\//,
  // The picture in the phone's message; its random name is the key
  /^\/snapshot\/[\w-]{32,}$/,
]

const digest = (text: string) => createHash('sha256').update(text).digest()
const tokenHash = (token: string) => digest(token).toString('hex')
export const hashPassword = (password: string) =>
  Bun.password.hash(password, { algorithm: 'argon2id' })

/** Only someone who can read the server's log may create the first account */
export const createSetupCode = () => randomBytes(5).toString('hex')

const tokenOf = (request: Request) =>
  parseCookies(request.headers.get('cookie')).get(SESSION_COOKIE) ?? ''

export const personOf = (db: Db, request: Request, now = Date.now()): Person | null => {
  const token = tokenOf(request)
  return token ? sessionUser(db, tokenHash(token), now) : null
}

const signIn = (db: Db, userId: number, now: number) => {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = now + SESSION_DAYS * 86_400_000
  addSession(db, { tokenHash: tokenHash(token), userId, expiresAt }, now)
  return token
}

const redirect = (location: string, cookie?: string) =>
  new Response(null, {
    status: 303,
    headers: { location, ...(cookie ? { 'set-cookie': cookie } : {}) },
  })

const wantsPage = (request: Request) =>
  request.method === 'GET' && (request.headers.get('accept') ?? '').includes('text/html')

/** A server function's client follows this marked body to the sign-in (router-core redirect.ts) */
const refuse = (location: string) =>
  Response.json(
    { error: 'not signed in', isSerializedRedirect: true, href: location, reloadDocument: true },
    { status: 401 },
  )

export type AuthOptions = { db: Db; setupCode: string; address?: string | null }

export const createAuth = ({ db, setupCode }: Omit<AuthOptions, 'address'>) => {
  /** Failed attempts per client, in memory */
  let failures = new Map<string, readonly number[]>()

  /** Counts the attempt before the check, so attempts sent together do not all pass the limit */
  const attempt = async (key: string, now: number, check: () => Promise<boolean> | boolean) => {
    if (throttled(failures.get(key) ?? [], now)) return 'throttled' as const
    failures = pruneFailures(failures, now).set(key, recordFailure(failures.get(key) ?? [], now))
    if (!(await check())) return 'wrong' as const
    failures.delete(key)
    return 'ok' as const
  }

  const setup = async (request: Request, key: string, now: number) => {
    if (hasUsers(db)) return redirect('/login')
    const form = await request.formData()
    const code = String(form.get('code') ?? '').trim()
    const result = await attempt(key, now, () => timingSafeEqual(digest(code), digest(setupCode)))
    if (result !== 'ok') return redirect(`/setup?error=${result}`)
    const name = String(form.get('name') ?? '').trim()
    const password = String(form.get('password') ?? '')
    const problem = name ? passwordProblem(password, password) : 'name'
    if (problem) return redirect(`/setup?error=${problem}`)
    const hash = await hashPassword(password)
    if (hasUsers(db)) return redirect('/login')
    const token = signIn(db, addUser(db, name, hash), now)
    return redirect('/settings', sessionCookie(token, isHttps(request)))
  }

  const login = async (request: Request, key: string, now: number) => {
    const form = await request.formData()
    const user = findUser(db, String(form.get('name') ?? '').trim())
    const password = String(form.get('password') ?? '')
    const result = await attempt(key, now, async () => {
      // Without an account the same work is done, so the time tells no names
      if (!user) await hashPassword(password)
      return user ? Bun.password.verify(password, user.passwordHash) : false
    })
    if (result !== 'ok' || !user) return redirect(`/login?error=${result}`)
    const next = safeRedirect(String(form.get('next') ?? '/'))
    return redirect(next, sessionCookie(signIn(db, user.id, now), isHttps(request)))
  }

  /** Answers the forms and turns away visitors without a session; null lets the request pass */
  return async (request: Request, address: string | null = null): Promise<Response | null> => {
    const now = Date.now()
    const { pathname: path } = new URL(request.url)
    const post = request.method === 'POST'
    if (request.method !== 'GET' && request.method !== 'HEAD' && !isSameOrigin(request))
      return new Response('Cross-site request refused', { status: 403 })
    const key = clientOf(request.headers.get('x-forwarded-for'), address)
    if (path === '/auth/setup' && post) return setup(request, key, now)
    if (path === '/auth/login' && post) return login(request, key, now)
    if (path === '/auth/logout' && post) {
      deleteSession(db, tokenHash(tokenOf(request)))
      return redirect('/login', clearedSessionCookie(isHttps(request)))
    }
    if (!hasUsers(db)) {
      if (path === '/setup' || (path !== '/login' && PUBLIC.some((p) => p.test(path)))) return null
      return wantsPage(request) ? redirect('/setup') : refuse('/setup')
    }
    if (path === '/setup') return redirect('/')
    if (PUBLIC.some((p) => p.test(path)) || personOf(db, request, now)) return null
    return wantsPage(request) ? redirect('/login') : refuse('/login')
  }
}
