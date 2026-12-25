import { applyEvent, messageSchema, type States } from './protocol'

const PING_MS = 30_000
const ANSWER_MS = 10_000
const RETRY_MS = [1000, 2000, 5000, 15_000, 30_000]

export type HomeAssistantOptions = {
  /** e.g. http://homeassistant:8123 */
  url: string
  token: string
  entities: readonly string[]
  onStates: (states: States, before: States) => void
  onProblem?: (problem: string) => void
  retryMs?: readonly number[]
}

export type ServiceCall = {
  domain: string
  service: string
  entity?: string
  data?: Record<string, unknown>
}

type Pending = { resolve: () => void; reject: (error: Error) => void }

const socketUrl = (url: string) => new URL('/api/websocket', url.replace(/^http/, 'ws')).href

/** Keeps one connection open, follows the given entities and calls services */
export const connectHomeAssistant = (options: HomeAssistantOptions) => {
  const retry = options.retryMs ?? RETRY_MS
  const pending = new Map<number, Pending>()
  let states: States = new Map()
  let socket: WebSocket | null = null
  let ready = false
  let stopped = false
  let nextId = 1
  let attempt = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  let alive = true

  const update = (next: States) => {
    const before = states
    states = next
    options.onStates(next, before)
  }

  const send = (message: Record<string, unknown>) => {
    const id = nextId
    nextId += 1
    socket?.send(JSON.stringify({ id, ...message }))
    return id
  }

  const receive = (text: string) => {
    const parsed = messageSchema.safeParse(JSON.parse(text))
    if (!parsed.success) return
    const message = parsed.data
    if (message.type === 'auth_required') {
      socket?.send(JSON.stringify({ type: 'auth', access_token: options.token }))
    } else if (message.type === 'auth_invalid') {
      // A wrong token stays wrong, and Home Assistant bans clients that keep trying
      options.onProblem?.(`Home Assistant refused the token: ${message.message ?? ''}`)
      stop()
    } else if (message.type === 'auth_ok') {
      ready = true
      attempt = 0
      send({ type: 'subscribe_entities', entity_ids: options.entities })
    } else if (message.type === 'event') {
      update(applyEvent(states, message.event))
    } else if (message.type === 'pong') {
      alive = true
    } else {
      const call = pending.get(message.id)
      pending.delete(message.id)
      if (message.success) call?.resolve()
      else call?.reject(new Error(message.error?.message ?? 'Home Assistant refused the call'))
    }
  }

  const lost = () => {
    if (ready && !stopped) options.onProblem?.('connection to Home Assistant lost')
    ready = false
    for (const call of pending.values()) call.reject(new Error('connection to Home Assistant lost'))
    pending.clear()
    // Old states would show a lock as locked that nobody has heard of since
    update(new Map())
    if (stopped) return
    timer = setTimeout(open, retry[Math.min(attempt, retry.length - 1)])
    attempt += 1
  }

  const open = () => {
    alive = true
    const current = new WebSocket(socketUrl(options.url))
    socket = current
    current.onmessage = (event) => receive(String(event.data))
    current.onclose = () => {
      if (socket === current) lost()
    }
  }

  const ping = setInterval(() => {
    if (!ready) return
    if (!alive) {
      socket?.close()
      return
    }
    alive = false
    send({ type: 'ping' })
  }, PING_MS)

  const stop = () => {
    stopped = true
    clearTimeout(timer)
    clearInterval(ping)
    socket?.close()
  }

  /** Sent once and never again: a door command that got lost must not open the door later */
  const call = ({ domain, service, entity, data }: ServiceCall) =>
    new Promise<void>((resolve, reject) => {
      if (!ready) {
        reject(new Error('not connected to Home Assistant'))
        return
      }
      const id = send({
        type: 'call_service',
        domain,
        service,
        ...(entity ? { target: { entity_id: entity } } : {}),
        ...(data ? { service_data: data } : {}),
      })
      const limit = setTimeout(() => {
        pending.delete(id)
        reject(new Error('Home Assistant did not answer'))
      }, ANSWER_MS)
      pending.set(id, {
        resolve: () => {
          clearTimeout(limit)
          resolve()
        },
        reject: (error) => {
          clearTimeout(limit)
          reject(error)
        },
      })
    })

  open()
  return { call, stop, connected: () => ready }
}
