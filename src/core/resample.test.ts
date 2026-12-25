import { describe, expect, it } from 'vitest'
import { createDownsampler } from './resample'

describe('createDownsampler', () => {
  it.each([48_000, 44_100, 16_000, 8000])('keeps the length of a second at %i Hz', (rate) => {
    const convert = createDownsampler(rate)
    let samples = 0
    const blocks = Math.ceil(rate / 128)
    for (let i = 0; i < blocks; i += 1) samples += convert(new Float32Array(128)).length
    expect(Math.abs(samples - (blocks * 128 * 8000) / rate)).toBeLessThanOrEqual(1)
  })

  it('keeps the level and clips', () => {
    const convert = createDownsampler(48_000)
    expect([...convert(new Float32Array(12).fill(0.5))]).toEqual([16384, 16384])
    expect([...convert(new Float32Array(6).fill(2))]).toEqual([32767])
  })
})
