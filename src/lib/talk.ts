import { useEffect, useRef, useState } from 'react'
import { createDownsampler } from '~/core/resample'

export type TalkState = 'idle' | 'talking' | 'denied' | 'failed'

type Line = { stop: () => void }

const openMicrophone = () =>
  navigator.mediaDevices.getUserMedia({
    audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
  })

const socketUrl = () => `${location.origin.replace(/^http/, 'ws')}/api/talk`

const openLine = async (onClosed: (failed: boolean) => void): Promise<Line> => {
  const microphone = await openMicrophone()
  const context = new AudioContext()
  const release = () => {
    for (const track of microphone.getTracks()) track.stop()
    if (context.state !== 'closed') context.close()
  }
  try {
    await context.audioWorklet.addModule('/microphone.js')
  } catch (error) {
    release()
    throw error
  }
  const socket = new WebSocket(socketUrl())
  const convert = createDownsampler(context.sampleRate)
  // Speech from before the connection stands is kept, not lost
  let early: Int16Array<ArrayBuffer>[] = []
  let ended = false
  const node = new AudioWorkletNode(context, 'microphone', { numberOfOutputs: 0 })
  node.port.onmessage = ({ data }: MessageEvent<Float32Array>) => {
    const samples = convert(data)
    if (ended || samples.length === 0) return
    if (socket.readyState === WebSocket.OPEN) socket.send(samples)
    else early.push(samples)
  }
  context.createMediaStreamSource(microphone).connect(node)
  socket.onopen = () => {
    for (const samples of early) socket.send(samples)
    early = []
    if (ended) socket.send('end')
  }
  socket.onclose = ({ code }) => {
    release()
    onClosed(code !== 1000)
  }
  return {
    stop: () => {
      ended = true
      release()
      if (socket.readyState === WebSocket.OPEN) socket.send('end')
    },
  }
}

/** Push to talk. `simulated` only shows it, for the demo */
export const useTalk = (simulated: boolean) => {
  const [state, setState] = useState<TalkState>('idle')
  const line = useRef<Promise<Line> | null>(null)

  const stop = () => {
    line.current?.then((open) => open.stop()).catch(() => {})
    line.current = null
    setState((now) => (now === 'talking' ? 'idle' : now))
  }
  const start = () => {
    if (line.current) return
    setState('talking')
    if (simulated) return
    const opening = openLine((failed) => {
      if (failed) setState('failed')
      if (line.current === opening) line.current = null
    })
    line.current = opening
    opening.catch((error) => {
      line.current = null
      const denied = error instanceof DOMException && error.name === 'NotAllowedError'
      setState(denied ? 'denied' : 'failed')
    })
  }
  useEffect(
    () => () => {
      line.current?.then((open) => open.stop()).catch(() => {})
    },
    [],
  )
  return { state, start, stop }
}
