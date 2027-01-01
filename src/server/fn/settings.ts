import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { MAX_PASSWORD, MIN_PASSWORD } from '~/core/auth'
import { addUser, findUser, listUsers } from '~/db/store'
import { hashPassword } from '~/server/auth'
import { getRuntime } from '~/server/runtime'
import { loadSecrets, saveSecrets } from '~/server/secrets'

/** "stored" where the server cannot tell whether it works: the hub is only asked when needed */
export type ConnectionStatus = 'connected' | 'stored' | 'problem' | 'missing'

export const getSettings = createServerFn({ method: 'GET' }).handler(() => {
  const { db, current } = getRuntime()
  const secrets = db ? loadSecrets(db) : null
  const has = (value: string | undefined) => !db || Boolean(value)
  const homeAssistant: ConnectionStatus = has(secrets?.homeAssistantToken)
    ? current().homeAssistantConnected()
      ? 'connected'
      : 'problem'
    : 'missing'
  const doorbell: ConnectionStatus = has(secrets?.tapoPassword) ? 'stored' : 'missing'
  // Never the values themselves
  return {
    people: db ? listUsers(db).map((user) => user.name) : ['Demo'],
    homeAssistant,
    doorbell,
  }
})

export const updateSecrets = createServerFn({ method: 'POST' })
  .validator(
    z.object({
      homeAssistantToken: z.string().max(1000).optional(),
      tapoPassword: z.string().max(200).optional(),
    }),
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
