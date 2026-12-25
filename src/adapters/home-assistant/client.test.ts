import { afterEach, describe, expect, it } from 'vitest'
import { connectHomeAssistant, type HomeAssistantOptions } from './client'
import type { States } from './protocol'

const LOCK = 'lock.front_door'
const stops: (() => void)[] = []
afterEach(() => {
  for (const stop of stops.splice(0)) stop()
})

type Sent = { id?: number; type: string; [key: string]: unknown }

/** A Home Assistant with one lock; calls of "jam" fail */
const startServer = (token = 'good') => {
  const received: Sent[] = []
  const sockets = new Set<{ close: () => void; send: (text: string) => void }>()
  const server = Bun.serve({
    port: 0,
    fetch: (request, self) =>
      self.upgrade(request) ? undefined : new Response(null, { status: 400 }),
    websocket: {
      open: (ws) => {
        sockets.add(ws)
        ws.send(JSON.stringify({ type: 'auth_required', ha_version: '1' }))
      },
      close: (ws) => {
        sockets.delete(ws)
      },
      message: (ws, text) => {
        const message = JSON.parse(String(text)) as Sent
        received.push(message)
        const reply = (value: object) => ws.send(JSON.stringify(value))
        if (message.type === 'auth')
          reply({ type: message.access_token === token ? 'auth_ok' : 'auth_invalid' })
        if (message.type === 'subscribe_entities') {
          reply({ id: message.id, type: 'result', success: true, result: null })
          reply({ id: message.id, type: 'event', event: { a: { [LOCK]: { s: 'locked', a: {} } } } })
        }
        if (message.type === 'call_service')
          reply({
            id: message.id,
            type: 'result',
            success: message.service !== 'jam',
            ...(message.service === 'jam' ? { error: { code: 'x', message: 'jammed' } } : {}),
          })
      },
    },
  })
  stops.push(() => server.stop(true))
  return {
    received,
    url: `http://localhost:${server.port}`,
    change: (state: string) => {
      const event = { c: { [LOCK]: { '+': { s: state } } } }
      for (const ws of sockets) ws.send(JSON.stringify({ id: 1, type: 'event', event }))
    },
    drop: () => {
      for (const ws of sockets) ws.close()
    },
  }
}

const start = (url: string, options: Partial<HomeAssistantOptions> = {}) => {
  const seen: (string | undefined)[] = []
  const problems: string[] = []
  const client = connectHomeAssistant({
    url,
    token: 'good',
    entities: [LOCK],
    onStates: (states: States) => seen.push(states.get(LOCK)),
    onProblem: (problem) => problems.push(problem),
    retryMs: [10],
    ...options,
  })
  stops.push(client.stop)
  return { client, seen, problems }
}

const waitFor = async (check: () => boolean) => {
  for (let i = 0; i < 200 && !check(); i += 1) await Bun.sleep(5)
  expect(check()).toBe(true)
}

describe('connectHomeAssistant', () => {
  it('follows the entities', async () => {
    const server = startServer()
    const { seen } = start(server.url)
    await waitFor(() => seen.at(-1) === 'locked')
    server.change('unlocked')
    await waitFor(() => seen.at(-1) === 'unlocked')
  })

  it('calls a service and passes on a refusal', async () => {
    const server = startServer()
    const { client, seen } = start(server.url)
    await waitFor(() => seen.at(-1) === 'locked')
    await client.call({ domain: 'lock', service: 'open', entity: LOCK })
    expect(server.received.at(-1)).toMatchObject({
      service: 'open',
      target: { entity_id: LOCK },
    })
    await expect(client.call({ domain: 'lock', service: 'jam' })).rejects.toThrow('jammed')
  })

  it('forgets the states when the connection drops, and comes back', async () => {
    const server = startServer()
    const { seen, problems } = start(server.url)
    await waitFor(() => seen.at(-1) === 'locked')
    server.drop()
    await waitFor(() => seen.includes(undefined))
    await waitFor(() => seen.at(-1) === 'locked')
    expect(problems).toEqual(['connection to Home Assistant lost'])
  })

  it('does not keep a command for later', async () => {
    const { client } = start('http://localhost:1')
    await expect(client.call({ domain: 'lock', service: 'open' })).rejects.toThrow('not connected')
  })

  it('stops after a refused token', async () => {
    const server = startServer()
    const { problems } = start(server.url, { token: 'bad' })
    await waitFor(() => problems.length === 1)
    await Bun.sleep(50)
    expect(server.received.filter((message) => message.type === 'auth')).toHaveLength(1)
  })
})
