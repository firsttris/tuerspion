// Home Assistant's WebSocket API, the few messages this app needs.
// Source: homeassistant/components/websocket_api (auth.py, commands.py: subscribe_entities).
import { z } from 'zod'

const changeSchema = z.object({ s: z.string().optional() })

export const messageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('auth_required') }),
  z.object({ type: z.literal('auth_ok') }),
  z.object({ type: z.literal('auth_invalid'), message: z.string().optional() }),
  z.object({
    type: z.literal('result'),
    id: z.number(),
    success: z.boolean(),
    error: z.object({ message: z.string() }).optional(),
  }),
  z.object({
    type: z.literal('event'),
    id: z.number(),
    event: z.object({
      /** added: the first answer, and entities that come back */
      a: z.record(z.string(), changeSchema).optional(),
      /** changed: only what differs */
      c: z.record(z.string(), z.object({ '+': changeSchema.optional() })).optional(),
      /** removed */
      r: z.array(z.string()).optional(),
    }),
  }),
  z.object({ type: z.literal('pong'), id: z.number() }),
])

type EntityEvent = Extract<z.infer<typeof messageSchema>, { type: 'event' }>['event']
export type States = ReadonlyMap<string, string>

export const applyEvent = (states: States, event: EntityEvent): States => {
  const added = Object.entries(event.a ?? {}).flatMap(([id, { s }]) =>
    s ? [[id, s] as const] : [],
  )
  const changed = Object.entries(event.c ?? {}).flatMap(([id, change]) => {
    const state = change['+']?.s
    return state ? [[id, state] as const] : []
  })
  const removed = new Set(event.r ?? [])
  return new Map([...states, ...added, ...changed].filter(([id]) => !removed.has(id)))
}
