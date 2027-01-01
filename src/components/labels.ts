import type { DoorAction, LockState } from '~/core/door'
import { m } from '~/paraglide/messages.js'

export const lockLabel: Record<LockState, () => string> = {
  locked: m.lock_locked,
  unlocked: m.lock_unlocked,
  open: m.lock_open,
  locking: m.lock_locking,
  unlocking: m.lock_unlocking,
  opening: m.lock_opening,
  jammed: m.lock_jammed,
  unavailable: m.lock_unavailable,
}

export const activityLabel: Record<'ring' | DoorAction, () => string> = {
  ring: m.activity_ring,
  open: m.activity_open,
  unlock: m.activity_unlock,
  lock: m.activity_lock,
}
