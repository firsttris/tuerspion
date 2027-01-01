import { describe, expect, it } from 'vitest'
import { PART_SAMPLES } from '~/core/ts-mux'
import { createTalkLine } from './talk-line'

const createSpeaker = () => {
  const events: string[] = []
  const parts: Uint8Array[] = []
  return {
    events,
    parts,
    driver: {
      wake: async () => {
        events.push('wake')
      },
      open: async () => {
        events.push('open')
        return {
          send: (alaw: Uint8Array) => {
            parts.push(alaw)
          },
          close: () => {
            events.push('close')
          },
        }
      },
    },
  }
}

const speak = (line: ReturnType<typeof createTalkLine>, samples: number) =>
  new Promise<string | null>((resolve) => {
    const call = line.start(resolve)
    call?.push(new Int16Array(samples).fill(1000))
    call?.finish()
  })

describe('createTalkLine', () => {
  it('wakes the speaker first and plays everything to the end', async () => {
    const { driver, events, parts } = createSpeaker()
    expect(await speak(createTalkLine(driver, 1), PART_SAMPLES * 2 + 10)).toBeNull()
    expect(events).toEqual(['wake', 'open', 'close'])
    // Two full parts, the rest filled up with silence, and three parts of silence after it
    expect(parts).toHaveLength(6)
    expect(parts.every((part) => part.length === PART_SAMPLES)).toBe(true)
  })

  it('does not wake a speaker that just spoke', async () => {
    const { driver, events } = createSpeaker()
    const line = createTalkLine(driver, 1)
    await speak(line, 100)
    await Bun.sleep(1)
    await speak(line, 100)
    expect(events.filter((event) => event === 'wake')).toHaveLength(1)
  })

  it('lets only one person speak', async () => {
    const { driver } = createSpeaker()
    const line = createTalkLine(driver, 1)
    const first = line.start(() => {})
    expect(line.start(() => {})).toBeNull()
    first?.finish()
  })

  it('reports a hub that refuses and is free again', async () => {
    const line = createTalkLine({
      wake: async () => {},
      open: async () => {
        throw new Error('refused')
      },
    })
    expect(await speak(line, 1)).toBe('refused')
    await Bun.sleep(1)
    expect(line.start(() => {})).not.toBeNull()
  })
})
