// The one door of this process: its state, what happened, and who wants to hear about changes.
import { canCommand, type DoorAction, type LockState } from '~/core/door'
import type { Activity } from '~/db/store'

/** Moves the lock; rejects when it did not work */
export type LockDriver = (action: DoorAction) => Promise<void>

/** Switches the lamp; rejects when it did not work */
export type LightDriver = (on: boolean) => Promise<void>

export type ActivityLog = {
  add: (entry: Omit<Activity, 'id'>) => void
  recent: () => Activity[]
}

/** For the demo and the tests */
export const memoryLog = (): ActivityLog => {
  let entries: readonly Activity[] = []
  return {
    add: (entry) => {
      entries = [{ ...entry, id: (entries[0]?.id ?? 0) + 1 }, ...entries].slice(0, 50)
    },
    recent: () => [...entries],
  }
}

export const createDoor = (
  drive: LockDriver,
  initial: LockState,
  log: ActivityLog = memoryLog(),
  now: () => number = Date.now,
) => {
  const listeners = new Set<() => void>()
  let lock = initial
  let lastRing: number | null = null
  /** null: there is no lamp, or it cannot be reached */
  let light: boolean | null = null
  let busy = false

  const changed = () => {
    for (const listener of listeners) listener()
  }
  const record = (kind: Activity['kind'], ok = true, person: string | null = null) => {
    log.add({ at: now(), kind, ok, person })
    changed()
  }

  return {
    view: () => ({ lock, light, activity: log.recent(), lastRing, now: now() }),
    setLock: (state: LockState) => {
      if (state === lock) return
      lock = state
      changed()
    },
    setLight: (on: boolean | null) => {
      if (on === light) return
      light = on
      changed()
    },
    ring: () => {
      lastRing = now()
      record('ring')
    },
    /** One command at a time, tried once; false when the lock refused or was not ready */
    command: async (action: DoorAction, person: string | null = null): Promise<boolean> => {
      if (busy || !canCommand(lock)) return false
      busy = true
      try {
        await drive(action)
        if (action === 'open') lastRing = null
        record(action, true, person)
        return true
      } catch {
        record(action, false, person)
        return false
      } finally {
        busy = false
      }
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

export type Door = ReturnType<typeof createDoor>
