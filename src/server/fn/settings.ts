import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { MAX_PASSWORD, MIN_PASSWORD } from '~/core/auth'
import { addUser, findUser, listUsers } from '~/db/store'
import { hashPassword } from '~/server/auth'
import { getRuntime } from '~/server/runtime'
import { loadSecrets, saveSecrets } from '~/server/secrets'

export const getSettings = createServerFn({ method: 'GET' }).handler(() => {
  const { db } = getRuntime()
  if (!db) return { people: ['Demo'], homeAssistantToken: true, tapoPassword: true }
  const secrets = loadSecrets(db)
  return {
    people: listUsers(db).map((user) => user.name),
    // Only whether there is one, never the value
    homeAssistantToken: secrets.homeAssistantToken !== '',
    tapoPassword: secrets.tapoPassword !== '',
  }
})

export const updateSecrets = createServerFn({ method: 'POST' })
  .validator(
    z.object({ homeAssistantToken: z.string().max(1000), tapoPassword: z.string().max(200) }),
  )
  .handler(async ({ data }) => {
    const { db, restart } = getRuntime()
    if (!db) return
    saveSecrets(db, data)
    await restart()
  })

export const addPerson = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      name: z.string().trim().min(1).max(60),
      password: z.string().min(MIN_PASSWORD).max(MAX_PASSWORD),
    }),
  )
  .handler(async ({ data }) => {
    const { db } = getRuntime()
    if (!db || findUser(db, data.name)) return { ok: false }
    addUser(db, data.name, await hashPassword(data.password))
    return { ok: true }
  })
