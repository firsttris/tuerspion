import { describe, expect, it } from 'vitest'
import { canCommand, isRing, isRinging, lockStateOf, RING_MS } from './door'

describe('door', () => {
  it('takes only a change from off to on as a ring', () => {
    expect(isRing('off', 'on')).toBe(true)
    expect(isRing('unavailable', 'on')).toBe(false)
    expect(isRing(undefined, 'on')).toBe(false)
    expect(isRing('on', 'off')).toBe(false)
  })

  it('refuses commands while the lock moves or is away', () => {
    expect((['locked', 'unlocked', 'open', 'jammed'] as const).every(canCommand)).toBe(true)
    expect((['locking', 'opening', 'unavailable'] as const).some(canCommand)).toBe(false)
  })

  it('counts an unknown state as not reachable', () => {
    expect(lockStateOf('unknown')).toBe('unavailable')
    expect(lockStateOf('locked')).toBe('locked')
  })

  it('stops ringing after a while', () => {
    expect(isRinging(null, 0)).toBe(false)
    expect(isRinging(0, RING_MS - 1)).toBe(true)
    expect(isRinging(0, RING_MS)).toBe(false)
  })
})
