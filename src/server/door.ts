// The one door of this process: its state, what happened, and who wants to hear about changes.
import '@tanstack/react-start/server-only'
import { canCommand, type DoorAction, type LockState } from '~/core/door'

export type Activity = { id: number; at: number; kind: 'ring' | DoorAction; ok: boolean }

/** Moves the lock; rejects when it did not work */
export type LockDriver = (action: DoorAction) => Promise<void>

const KEEP = 50

export const createDoor = (drive: LockDriver, initial: LockState, now: () => number = Date.now) => {
  const listeners = new Set<() => void>()
  let lock = initial
  let activity: readonly Activity[] = []
  let lastRing: number | null = null
  let nextId = 1
  let busy = false

  const changed = () => {
    for (const listener of listeners) listener()
  }
  const record = (kind: Activity['kind'], ok = true) => {
    activity = [{ id: nextId, at: now(), kind, ok }, ...activity].slice(0, KEEP)
    nextId += 1
    changed()
  }

  return {
    view: () => ({ lock, activity, lastRing, now: now() }),
    setLock: (state: LockState) => {
      if (state === lock) return
      lock = state
      changed()
    },
    ring: () => {
      lastRing = now()
      record('ring')
    },
    /** One command at a time, tried once; false when the lock refused or was not ready */
    command: async (action: DoorAction): Promise<boolean> => {
      if (busy || !canCommand(lock)) return false
      busy = true
      try {
        await drive(action)
        if (action === 'open') lastRing = null
        record(action)
        return true
      } catch {
        record(action, false)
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
