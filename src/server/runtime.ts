import '@tanstack/react-start/server-only'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { loadConfig } from '~/config'
import { openDb } from '~/db/client'
import { hasUsers } from '~/db/store'
import { createDemoDoor } from '~/demo/door'
import { createAuth, createSetupCode, personOf } from './auth'
import { createLog } from './log'
import { startRealDoor } from './real-door'

type Parts = Pick<
  ReturnType<typeof startRealDoor>,
  'door' | 'go2rtc' | 'talk' | 'snapshot' | 'ready' | 'homeAssistantConnected' | 'switchLight'
>

const start = () => {
  const config = loadConfig()
  const log = createLog(config.LOG_LEVEL)
  if (config.TUERSPION_DEMO) {
    const door = createDemoDoor()
    const demo: Parts = {
      door,
      switchLight: async (on) => door.setLight(on),
      go2rtc: null,
      talk: null,
      snapshot: () => null,
      ready: { homeAssistant: true, hub: true },
      homeAssistantConnected: () => true,
    }
    return {
      config,
      log,
      db: null,
      current: () => demo,
      auth: null,
      person: () => ({ id: 0, name: 'Demo' }),
      restart: async () => {},
      stop: async () => {},
    }
  }
  mkdirSync(config.DATA_DIR, { recursive: true })
  const db = openDb(join(config.DATA_DIR, 'tuerspion.db'))
  const setupCode = createSetupCode()
  if (!hasUsers(db))
    log.info(`No account yet. Open ${config.TUERSPION_URL}/setup, code: ${setupCode}`)
  let real = startRealDoor(config, db, log)
  const stop = () => real.stop()
  return {
    config,
    log,
    db,
    current: (): Parts => real,
    auth: createAuth({ db, setupCode }),
    person: (request: Request) => personOf(db, request),
    /** With new secrets; the ports must be free before the next start */
    restart: async () => {
      await stop()
      real = startRealDoor(config, db, log)
    },
    stop: async () => {
      await stop()
      db.$client.close()
    },
  }
}

// On globalThis, so a hot reload in dev does not start a second door
const holder = globalThis as typeof globalThis & { __tuerspion?: ReturnType<typeof start> }

export const getRuntime = () => {
  holder.__tuerspion ??= start()
  return holder.__tuerspion
}
