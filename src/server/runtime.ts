import '@tanstack/react-start/server-only'
import { loadConfig } from '~/config'
import { createDemoDoor } from '~/demo/door'

const start = () => {
  const config = loadConfig()
  return { config, door: createDemoDoor() }
}

// On globalThis, so a hot reload in dev does not start a second door
const holder = globalThis as typeof globalThis & { __tuerspion?: ReturnType<typeof start> }

export const getRuntime = () => {
  holder.__tuerspion ??= start()
  return holder.__tuerspion
}
