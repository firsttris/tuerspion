import { useEffect, useState } from 'react'

/** The doorbell's microphone is quiet; much more than 6 dB mostly brings up noise and feedback */
const GAIN = 2
/** Below speech there is only rumble: wind, traffic, the housing */
const LOW_CUT_HZ = 150

/**
 * Plays the door's sound louder than a video element can. The compressor holds back what is loud
 * already, so a shout or the bell does not clip. The element itself stays muted.
 * `quiet` while talking, against echo.
 */
export const useDoorSound = (stream: MediaStream | null, quiet: boolean) => {
  const [output, setOutput] = useState<{ context: AudioContext; gain: GainNode } | null>(null)

  /** Called from a tap: browsers start sound for nothing less */
  const toggle = () => {
    if (output) {
      setOutput(null)
      return
    }
    const context = new AudioContext()
    const gain = context.createGain()
    const lowCut = context.createBiquadFilter()
    lowCut.type = 'highpass'
    lowCut.frequency.value = LOW_CUT_HZ
    const limiter = context.createDynamicsCompressor()
    limiter.threshold.value = -12
    limiter.ratio.value = 12
    gain.connect(lowCut).connect(limiter).connect(context.destination)
    setOutput({ context, gain })
  }

  useEffect(() => {
    if (!output || !stream || stream.getAudioTracks().length === 0) return
    const source = output.context.createMediaStreamSource(stream)
    source.connect(output.gain)
    return () => source.disconnect()
  }, [output, stream])

  useEffect(() => {
    output?.gain.gain.setTargetAtTime(quiet ? 0 : GAIN, output.context.currentTime, 0.02)
  }, [output, quiet])

  // Leaving the page ends the sound
  useEffect(() => {
    return () => {
      if (output && output.context.state !== 'closed') output.context.close()
    }
  }, [output])

  return { on: output !== null, toggle }
}
