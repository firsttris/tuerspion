// What the page knows about the door, and what a person may do with it.

export const LOCK_STATES = [
  'locked',
  'unlocked',
  'open',
  'locking',
  'unlocking',
  'opening',
  'jammed',
  'unavailable',
] as const
export type LockState = (typeof LOCK_STATES)[number]

export const DOOR_ACTIONS = ['open', 'unlock', 'lock'] as const
export type DoorAction = (typeof DOOR_ACTIONS)[number]

/** How long after a ring the page stays in "someone is at the door" */
export const RING_MS = 90_000

/** Home Assistant's state of a lock; anything unknown counts as not reachable */
export const lockStateOf = (state: string | undefined): LockState =>
  LOCK_STATES.find((known) => known === state) ?? 'unavailable'

const MOVING: readonly LockState[] = ['locking', 'unlocking', 'opening']
export const isMoving = (state: LockState) => MOVING.includes(state)

/**
 * No command while the lock moves or cannot be reached. A jammed lock may be tried again by hand:
 * that is a person's decision, never the app's.
 */
export const canCommand = (state: LockState) => state !== 'unavailable' && !isMoving(state)

/** A press of the button: the sensor goes from off to on; coming back from "unavailable" is none */
export const isRing = (before: string | undefined, after: string | undefined) =>
  before === 'off' && after === 'on'

export const isRinging = (lastRing: number | null, now: number) =>
  lastRing !== null && now - lastRing < RING_MS
