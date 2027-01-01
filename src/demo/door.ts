import type { DoorAction, LockState } from '~/core/door'
import { createDoor, type Door } from '~/server/door'

const STEPS: Record<DoorAction, readonly [LockState, LockState]> = {
  open: ['opening', 'unlocked'],
  unlock: ['unlocking', 'unlocked'],
  lock: ['locking', 'locked'],
}

/** A door that takes as long as a real lock and never fails */
export const createDemoDoor = (moveMs = 1500): Door => {
  const door: Door = createDoor(async (action) => {
    const [moving, done] = STEPS[action]
    door.setLock(moving)
    await Bun.sleep(moveMs)
    door.setLock(done)
  }, 'locked')
  door.setLight(false)
  door.ring()
  return door
}
