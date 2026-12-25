import { describe, expect, it } from 'vitest'
import fixture from '../../tests/fixtures/ts-mux.json'
import { muxPart, PART_SAMPLES } from './ts-mux'

const bytes = (hex: string) => Uint8Array.from(Buffer.from(hex, 'hex'))

describe('muxPart', () => {
  it.each(fixture.groups)('matches the reference at pts $pts', ({ input, pts, part }) => {
    expect(Buffer.from(muxPart(bytes(input), pts)).toString('hex')).toBe(part)
  })

  it('refuses a part of the wrong size', () => {
    expect(() => muxPart(new Uint8Array(PART_SAMPLES - 1), 0)).toThrow(RangeError)
  })
})
