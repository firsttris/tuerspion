export const TALK_RATE = 8000

/**
 * Brings microphone samples down to 8 kHz by averaging, which also takes off most of what would
 * alias. Keeps the rest of each block for the next, so no click falls between two blocks.
 */
export const createDownsampler = (from: number) => {
  const step = from / TALK_RATE
  let rest = new Float32Array(0)
  let offset = 0
  return (block: Float32Array): Int16Array<ArrayBuffer> => {
    const input = new Float32Array(rest.length + block.length)
    input.set(rest)
    input.set(block, rest.length)
    const count = Math.max(0, Math.floor((input.length - offset) / step))
    const output = new Int16Array(count)
    for (let i = 0; i < count; i += 1) {
      const start = Math.floor(offset + i * step)
      const end = Math.max(start + 1, Math.floor(offset + (i + 1) * step))
      const slice = input.subarray(start, end)
      const mean = slice.reduce((sum, value) => sum + value, 0) / slice.length
      output[i] = Math.round(Math.max(-1, Math.min(1, mean)) * 32767)
    }
    const used = offset + count * step
    rest = input.slice(Math.floor(used))
    offset = used - Math.floor(used)
    return output
  }
}
