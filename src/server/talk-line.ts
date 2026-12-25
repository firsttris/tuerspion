// One person at a time speaks through the door. The browser sends 16-bit samples at 8 kHz as they
// come; they are cut into parts and sent at the pace the doorbell plays them.
import { ALAW_SILENCE, encodeAlaw } from '~/core/alaw'
import { PART_MS, PART_SAMPLES } from '~/core/ts-mux'

export type Speaker = { send: (alaw: Uint8Array) => void; close: () => void }
export type SpeakerDriver = { wake: () => Promise<void>; open: () => Promise<Speaker> }

/** After this pause the speaker sleeps again and the first session would be lost */
const AWAKE_MS = 10_000
/** Speech waiting while the speaker wakes; more would only be an echo of the past */
const MAX_WAITING = 8000 * 6
/** Parts of silence after the last word, so the doorbell plays it to the end */
const TAIL_PARTS = 3

export const createTalkLine = (driver: SpeakerDriver, partMs = PART_MS) => {
  let taken = false
  let lastEnd = Number.NEGATIVE_INFINITY

  const connect = async () => {
    if (Date.now() - lastEnd > AWAKE_MS) await driver.wake()
    return driver.open()
  }

  /** null while someone else speaks */
  const start = (onEnd: (problem: string | null) => void) => {
    if (taken) return null
    taken = true
    let waiting = new Uint8Array(0)
    let finished = false
    let tail = TAIL_PARTS

    const nextPart = (): Uint8Array | null => {
      if (waiting.length >= PART_SAMPLES) {
        const part = waiting.slice(0, PART_SAMPLES)
        waiting = waiting.slice(PART_SAMPLES)
        return part
      }
      if (!finished) return null
      if (waiting.length === 0 && tail === 0) return null
      if (waiting.length === 0) tail -= 1
      const part = new Uint8Array(PART_SAMPLES).fill(ALAW_SILENCE)
      part.set(waiting)
      waiting = new Uint8Array(0)
      return part
    }

    const play = async () => {
      const speaker = await connect()
      try {
        let due = Date.now()
        while (!finished || waiting.length > 0 || tail > 0) {
          const part = nextPart()
          if (part) speaker.send(part)
          due = Math.max(due + (part ? partMs : partMs / 6), Date.now() - partMs)
          await Bun.sleep(Math.max(0, due - Date.now()))
        }
      } finally {
        speaker.close()
      }
    }

    play()
      .then(() => onEnd(null))
      .catch((error) => onEnd(error instanceof Error ? error.message : String(error)))
      .finally(() => {
        lastEnd = Date.now()
        taken = false
      })

    return {
      push: (pcm: Int16Array) => {
        if (!finished)
          waiting = Uint8Array.from([...waiting, ...encodeAlaw(pcm)]).slice(-MAX_WAITING)
      },
      finish: () => {
        finished = true
      },
    }
  }
  return { start }
}

export type TalkLine = ReturnType<typeof createTalkLine>
