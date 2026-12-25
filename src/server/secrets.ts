import type { Db } from '~/db/client'
import { getSetting, setSetting } from '~/db/store'

/** Entered on the settings page, kept on the server and never sent back to a browser */
export const SECRETS = ['homeAssistantToken', 'tapoPassword'] as const
export type SecretName = (typeof SECRETS)[number]
export type Secrets = Record<SecretName, string>

export const loadSecrets = (db: Db): Secrets => ({
  homeAssistantToken: getSetting(db, 'homeAssistantToken') ?? '',
  tapoPassword: getSetting(db, 'tapoPassword') ?? '',
})

/** An empty field keeps what is stored */
export const saveSecrets = (db: Db, secrets: Partial<Secrets>) => {
  for (const name of SECRETS) {
    const value = secrets[name]?.trim()
    if (value) setSetting(db, name, value)
  }
}
