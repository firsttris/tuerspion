import { describe, expect, it } from 'vitest'
import { createDoor, memoryLog } from './door'

describe('createDoor', () => {
  it('records a ring and tells the listeners', () => {
    let told = 0
    const door = createDoor(
      async () => {},
      'locked',
      memoryLog(),
      () => 1000,
    )
    const leave = door.subscribe(() => {
      told += 1
    })
    door.ring()
    leave()
    door.ring()
    expect(told).toBe(1)
    expect(door.view()).toMatchObject({ lastRing: 1000 })
  })

  it('tries a failed command once and records it', async () => {
    let tries = 0
    const door = createDoor(async () => {
      tries += 1
      throw new Error('no answer')
    }, 'locked')
    expect(await door.command('open')).toBe(false)
    expect(tries).toBe(1)
    expect(door.view().activity[0]).toMatchObject({ kind: 'open', ok: false })
  })

  it('takes one command at a time', async () => {
    const actions: string[] = []
    const door = createDoor(async (action) => {
      actions.push(action)
      await Bun.sleep(5)
    }, 'locked')
    const results = await Promise.all([door.command('open'), door.command('open')])
    expect(results).toEqual([true, false])
    expect(actions).toEqual(['open'])
  })

  it('leaves an unreachable lock alone', async () => {
    const door = createDoor(async () => {
      throw new Error('must not be called')
    }, 'unavailable')
    expect(await door.command('lock')).toBe(false)
    expect(door.view().activity).toEqual([])
  })
})
