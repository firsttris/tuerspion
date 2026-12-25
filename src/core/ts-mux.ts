// The MPEG-TS parts a Tapo hub passes on to a doorbell's speaker. The framing is the vendor's, not
// the standard's: PAT and PMT in every part, their CRC left at zero, the PES length 8 too low and
// the continuity counters restarted each time. Do not "fix" it, the device drops anything else.
// Source: mux_group() in nell96-au/tapo-hub-talk (MIT), checked byte for byte in ts-mux.test.ts.

/** A-law bytes per part: 120 ms at 8 kHz */
export const PART_SAMPLES = 960
export const PART_MS = 120
/** The same 120 ms on the 90 kHz clock */
export const PTS_STEP = 10_800

const PACKET = 188
const PTS_LIMIT = 2n ** 33n

const padded = (hex: string): Uint8Array => {
  const packet = new Uint8Array(PACKET).fill(0xff)
  packet.set(Buffer.from(hex, 'hex'))
  return packet
}

const PAT = padded('474000100000b00d0001c100000001e04200000000')
const PMT = padded('474042100002b0120001c10000e100f00090e044f00000000000')

/** The 5-byte PTS field; the clock wraps at 33 bits, more than a number's bit operations hold */
const ptsField = (pts: number): number[] => {
  const t = BigInt(pts) % PTS_LIMIT
  const byte = (shift: bigint, mask: bigint) => Number((t >> shift) & mask)
  return [
    0x21 | byte(29n, 0x0en),
    byte(22n, 0xffn),
    1 | byte(14n, 0xfen),
    byte(7n, 0xffn),
    1 | (byte(0n, 0x7fn) << 1),
  ]
}

/** One part of 1504 bytes: PAT, PMT and one PES packet over six TS packets */
export const muxPart = (alaw: Uint8Array, pts: number): Uint8Array => {
  if (alaw.length !== PART_SAMPLES)
    throw new RangeError(`a part takes ${PART_SAMPLES} samples, got ${alaw.length}`)
  const pes = [0, 0, 1, 0xc0, 0x03, 0xc0, 0x80, 0x80, 0x05, ...ptsField(pts)]
  const first = [0x47, 0x40, 0x44, 0x30, 0x01, 0x00, ...pes, ...alaw.subarray(0, 168)]
  const middle = [1, 2, 3, 4].flatMap((counter) => [
    ...[0x47, 0x00, 0x44, 0x10 | counter],
    ...alaw.subarray(168 + 184 * (counter - 1), 168 + 184 * counter),
  ])
  const last = [0x47, 0x00, 0x44, 0x35, 0x7f, 0x00, ...new Array<number>(126).fill(0xff)]
  return Uint8Array.from([...PAT, ...PMT, ...first, ...middle, ...last, ...alaw.subarray(904)])
}
