import { useEffect, useState } from 'react'

export const MAX_VOLUME = 10
const DEFAULT_VOLUME = 5
const KEY = 'tuerspion-volume'

/** Even steps for the ear: 0 is silent, 1 leaves the sound as it comes, 10 adds 24 dB */
const gainOf = (volume: number) => (volume === 0 ? 0 : 10 ** (((volume - 1) * 24) / 9 / 20))

const storedVolume = () => {
  try {
    const value = Number(localStorage.getItem(KEY) ?? DEFAULT_VOLUME)
    return value >= 0 && value <= MAX_VOLUME ? value : DEFAULT_VOLUME
  } catch {
    return DEFAULT_VOLUME
  }
}

const filter = (
  context: AudioContext,
  type: BiquadFilterType,
  frequency: number,
  gain = 0,
  q = 0.7,
) => {
  const node = context.createBiquadFilter()
  node.type = type
  node.frequency.value = frequency
  node.gain.value = gain
  node.Q.value = q
  return node
}

/**
 * The doorbell sends raw telephone sound (8 kHz, up to 4 kHz), quiet and dull. This makes speech
 * clearer: rumble out, less of the boomy low end, more of the range consonants live in, and a
 * limiter so that a shout or the bell does not clip.
 */
const openOutput = () => {
  const context = new AudioContext()
  const input = filter(context, 'highpass', 180)
  const lessBoom = filter(context, 'peaking', 350, -5, 0.9)
  const clearer = filter(context, 'peaking', 2600, 8, 0.8)
  const volume = context.createGain()
  const limiter = context.createDynamicsCompressor()
  limiter.threshold.value = -14
  limiter.ratio.value = 12
  limiter.attack.value = 0.003
  input
    .connect(lessBoom)
    .connect(clearer)
    .connect(volume)
    .connect(limiter)
    .connect(context.destination)
  return { context, input, volume }
}

/**
 * Plays the door's sound louder and clearer than a video element can, which stays muted.
 * `quiet` while talking, against echo.
 */
export const useDoorSound = (stream: MediaStream | null, quiet: boolean) => {
  const [output, setOutput] = useState<ReturnType<typeof openOutput> | null>(null)
  const [volume, setVolume] = useState(DEFAULT_VOLUME)

  useEffect(() => setVolume(storedVolume()), [])

  useEffect(() => {
    if (!output || !stream) return
    const source = output.context.createMediaStreamSource(stream)
    source.connect(output.input)
    return () => source.disconnect()
  }, [output, stream])

  useEffect(() => {
    output?.volume.gain.setTargetAtTime(
      quiet ? 0 : gainOf(volume),
      output.context.currentTime,
      0.02,
    )
  }, [output, quiet, volume])

  // Leaving the page or switching off ends the sound
  useEffect(() => {
    return () => {
      if (output && output.context.state !== 'closed') output.context.close()
    }
  }, [output])

  return {
    on: output !== null,
    /** Called from a tap: browsers start sound for nothing less */
    toggle: () => setOutput(output ? null : openOutput()),
    volume,
    changeVolume: (value: number) => {
      setVolume(value)
      try {
        localStorage.setItem(KEY, String(value))
      } catch {
        // Without storage it holds for this visit
      }
    },
  }
}
