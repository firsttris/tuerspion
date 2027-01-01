import { type RefObject, useEffect, useState } from 'react'

const RETRY_MS = 3000
/** Addresses found by then go into the offer; the server needs none of them to answer */
const GATHER_MS = 500

const gathered = (peer: RTCPeerConnection) =>
  new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, GATHER_MS)
    peer.addEventListener('icegatheringstatechange', () => {
      if (peer.iceGatheringState !== 'complete') return
      clearTimeout(timer)
      resolve()
    })
  })

const negotiate = async (peer: RTCPeerConnection, signal: AbortSignal) => {
  peer.addTransceiver('video', { direction: 'recvonly' })
  peer.addTransceiver('audio', { direction: 'recvonly' })
  await peer.setLocalDescription()
  await gathered(peer)
  const response = await fetch('/api/webrtc', {
    method: 'POST',
    headers: { 'content-type': 'application/sdp' },
    body: peer.localDescription?.sdp ?? '',
    signal,
  })
  if (!response.ok) throw new Error('no picture')
  await peer.setRemoteDescription({ type: 'answer', sdp: await response.text() })
}

export type PictureState = 'loading' | 'playing' | 'failed'

/** Plays the door into the video while the page is visible: in the background it only costs battery */
export const useLivePicture = (video: RefObject<HTMLVideoElement | null>, enabled: boolean) => {
  const [state, setState] = useState<PictureState>('loading')
  const [sound, setSound] = useState<MediaStream | null>(null)
  useEffect(() => {
    if (!enabled) return
    let end = () => {}

    const start = () => {
      end()
      const abort = new AbortController()
      const peer = new RTCPeerConnection()
      let timer: ReturnType<typeof setTimeout> | undefined
      end = () => {
        abort.abort()
        clearTimeout(timer)
        peer.close()
      }
      const retry = () => {
        if (abort.signal.aborted || timer) return
        setState('failed')
        timer = setTimeout(start, RETRY_MS)
      }
      const stream = new MediaStream()
      peer.ontrack = ({ track }) => {
        stream.addTrack(track)
        if (video.current) video.current.srcObject = stream
        if (track.kind === 'audio') setSound(new MediaStream([track]))
      }
      peer.onconnectionstatechange = () => {
        if (['failed', 'disconnected', 'closed'].includes(peer.connectionState)) retry()
      }
      negotiate(peer, abort.signal).catch(retry)
    }

    const follow = () => {
      if (document.visibilityState === 'visible') start()
      else end()
    }
    const playing = () => setState('playing')
    const element = video.current
    element?.addEventListener('playing', playing)
    document.addEventListener('visibilitychange', follow)
    follow()
    return () => {
      document.removeEventListener('visibilitychange', follow)
      element?.removeEventListener('playing', playing)
      end()
    }
  }, [video, enabled])
  return { state, sound }
}
