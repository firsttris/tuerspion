// G.711 A-law, the only codec the doorbell's speaker takes (8 kHz mono).

/** Linear zero in A-law */
export const ALAW_SILENCE = 0xd5

/** One 16-bit sample as A-law (ITU-T G.711, even bits inverted) */
export const encodeSample = (sample: number): number => {
  const sign = sample >= 0 ? 0x80 : 0
  const magnitude = Math.min(sample >= 0 ? sample : -sample - 1, 32767) >> 4
  const exponent = magnitude < 16 ? 0 : 28 - Math.clz32(magnitude)
  const mantissa = exponent < 2 ? magnitude & 0x0f : (magnitude >> (exponent - 1)) & 0x0f
  return (sign | (exponent << 4) | mantissa) ^ 0x55
}

export const encodeAlaw = (pcm: Int16Array): Uint8Array => Uint8Array.from(pcm, encodeSample)
