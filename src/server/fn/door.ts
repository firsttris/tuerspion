import { createServerFn } from '@tanstack/react-start'
import { getRequest } from '@tanstack/react-start/server'
import { z } from 'zod'
import { DOOR_ACTIONS } from '~/core/door'
import { getRuntime } from '~/server/runtime'

export const getDoor = createServerFn({ method: 'GET' }).handler(() => {
  const { config, current } = getRuntime()
  const { door, ready } = current()
  return {
    ...door.view(),
    demo: config.TUERSPION_DEMO,
    ready: ready.homeAssistant && ready.hub,
    picture: ready.hub && !config.TUERSPION_DEMO,
    timeZone: config.TZ,
  }
})

export const commandDoor = createServerFn({ method: 'POST' })
  .validator(z.object({ action: z.enum(DOOR_ACTIONS) }))
  .handler(async ({ data }) => {
    const { current, person, log } = getRuntime()
    const who = person(getRequest())
    if (!who) return { ok: false }
    const ok = await current().door.command(data.action, who.name)
    log.info({ action: data.action, ok }, 'door command')
    return { ok }
  })

export const switchLight = createServerFn({ method: 'POST' })
  .validator(z.object({ on: z.boolean() }))
  .handler(async ({ data }) => {
    await getRuntime().current().switchLight(data.on)
  })

export const ringDemo = createServerFn({ method: 'POST' }).handler(() => {
  const { config, current } = getRuntime()
  if (config.TUERSPION_DEMO) current().door.ring()
})
