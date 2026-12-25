import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { DOOR_ACTIONS } from '~/core/door'
import { getRuntime } from '~/server/runtime'

export const getDoor = createServerFn({ method: 'GET' }).handler(() => {
  const { config, door } = getRuntime()
  return { ...door.view(), demo: config.TUERSPION_DEMO, timeZone: config.TZ }
})

export const commandDoor = createServerFn({ method: 'POST' })
  .validator(z.object({ action: z.enum(DOOR_ACTIONS) }))
  .handler(async ({ data }) => ({ ok: await getRuntime().door.command(data.action) }))

export const ringDemo = createServerFn({ method: 'POST' }).handler(() => {
  const { config, door } = getRuntime()
  if (config.TUERSPION_DEMO) door.ring()
})
