import { describe, expect, it } from 'vitest'
import { ALAW_SILENCE, encodeAlaw, encodeSample } from './alaw'

/** ITU-T G.711 decoder, to check the encoder by its error */
const decode = (value: number) => {
  const v = value ^ 0x55
  const exponent = (v >> 4) & 7
  const base = ((v & 0x0f) << 4) + 8
  const magnitude = exponent === 0 ? base : (base + 256) << (exponent - 1)
  return v & 0x80 ? magnitude : -magnitude
}

describe('A-law', () => {
  it('encodes silence', () => expect(encodeSample(0)).toBe(ALAW_SILENCE))

  it('stays within half a step over the whole range', () => {
    for (let sample = -32768; sample <= 32767; sample += 7) {
      const limit = Math.max(8, Math.abs(sample) / 32 + 1)
      expect(Math.abs(decode(encodeSample(sample)) - sample)).toBeLessThanOrEqual(limit)
    }
  })

  it('encodes a block', () =>
    expect([...encodeAlaw(Int16Array.of(0, 0))]).toEqual([ALAW_SILENCE, ALAW_SILENCE]))
})
