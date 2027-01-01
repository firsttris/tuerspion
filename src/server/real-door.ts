// The real door: Home Assistant rings and moves the lock, the hub shows and speaks.
import '@tanstack/react-start/server-only'
import { randomBytes } from 'node:crypto'
import { startGo2rtc } from '~/adapters/go2rtc/go2rtc'
import { connectHomeAssistant } from '~/adapters/home-assistant/client'
import { openTalkSession, wakeSpeaker } from '~/adapters/tapo/talk'
import type { Config } from '~/config'
import { isRing, lockStateOf } from '~/core/door'
import type { Db } from '~/db/client'
import { addActivity, recentActivity } from '~/db/store'
import { createDoor, type LightDriver } from './door'
import type { Log } from './log'
import { loadSecrets } from './secrets'
import { createTalkLine } from './talk-line'

/** Pictures of the last rings, only in memory; the name is the key to it */
const KEEP_SNAPSHOTS = 5

const createSnapshots = () => {
  let kept: readonly (readonly [string, Uint8Array<ArrayBuffer>])[] = []
  return {
    add: (picture: Uint8Array<ArrayBuffer>) => {
      const name = randomBytes(24).toString('base64url')
      kept = [[name, picture] as const, ...kept].slice(0, KEEP_SNAPSHOTS)
      return name
    },
    get: (name: string) => kept.find(([key]) => key === name)?.[1] ?? null,
  }
}

const message = (config: Config, image?: string) => ({
  title: 'Es klingelt',
  message: 'Jemand steht an der Haustür.',
  data: {
    // The second message, with the picture, replaces the first and makes no sound
    tag: 'tuerspion-ring',
    ...(image ? { image, alert_once: true } : {}),
    // Android: open the page, wake the phone at once; iOS: `url`
    clickAction: config.TUERSPION_URL,
    url: config.TUERSPION_URL,
    channel: 'Haustür',
    importance: 'high',
    ttl: 0,
    priority: 'high',
    push: { 'interruption-level': 'time-sensitive' },
  },
})

const lightOf = (state: string | undefined) =>
  state === 'on' ? true : state === 'off' ? false : null

export const startRealDoor = (config: Config, db: Db, log: Log) => {
  const secrets = loadSecrets(db)
  const hub =
    config.TAPO_HUB && config.TAPO_DEVICE_ID && secrets.tapoPassword
      ? {
          host: config.TAPO_HUB,
          deviceId: config.TAPO_DEVICE_ID,
          password: secrets.tapoPassword,
        }
      : null
  const snapshots = createSnapshots()
  const go2rtc = hub
    ? startGo2rtc(hub, {
        binary: config.GO2RTC_BINARY,
        dataDir: config.DATA_DIR,
        webrtcPort: config.WEBRTC_PORT,
        onProblem: (problem) => log.warn(problem),
      })
    : null
  const talk = hub
    ? createTalkLine({
        wake: async () => {
          await wakeSpeaker(hub)
          await Bun.sleep(500)
        },
        open: () => openTalkSession(hub),
      })
    : null

  const homeAssistant = secrets.homeAssistantToken
    ? connectHomeAssistant({
        url: config.HOME_ASSISTANT_URL,
        token: secrets.homeAssistantToken,
        entities: [config.RING_ENTITY, config.LOCK_ENTITY, config.LIGHT_ENTITY].filter(Boolean),
        onStates: (states, before) => {
          door.setLock(lockStateOf(states.get(config.LOCK_ENTITY)))
          door.setLight(lightOf(states.get(config.LIGHT_ENTITY)))
          if (isRing(before.get(config.RING_ENTITY), states.get(config.RING_ENTITY))) ring()
        },
        onProblem: (problem) => log.warn(problem),
      })
    : null

  const door = createDoor(
    async (action) => {
      if (!homeAssistant) throw new Error('Home Assistant is not set up')
      await homeAssistant.call({ domain: 'lock', service: action, entity: config.LOCK_ENTITY })
    },
    'unavailable',
    {
      add: (entry) => addActivity(db, entry),
      recent: () => recentActivity(db, 20),
    },
  )

  const switchLight: LightDriver = async (on) => {
    if (!homeAssistant) throw new Error('Home Assistant is not set up')
    await homeAssistant.call({
      domain: 'light',
      service: on ? 'turn_on' : 'turn_off',
      entity: config.LIGHT_ENTITY,
    })
  }

  const notify = (image?: string) =>
    Promise.all(
      config.NOTIFY_SERVICES.map((service) =>
        homeAssistant
          ?.call({ domain: 'notify', service, data: message(config, image) })
          .catch((error) => log.warn({ err: error, service }, 'message not sent')),
      ),
    )

  const ring = () => {
    door.ring()
    notify()
    go2rtc
      ?.snapshot()
      .then((picture) => {
        if (picture) return notify(`${config.TUERSPION_URL}/snapshot/${snapshots.add(picture)}`)
      })
      .catch((error) => log.warn({ err: error }, 'no picture of the ring'))
  }

  return {
    door,
    switchLight,
    go2rtc,
    talk,
    snapshot: snapshots.get,
    ready: { homeAssistant: homeAssistant !== null, hub: hub !== null },
    homeAssistantConnected: () => homeAssistant?.connected() ?? false,
    stop: async () => {
      homeAssistant?.stop()
      await go2rtc?.stop()
    },
  }
}
