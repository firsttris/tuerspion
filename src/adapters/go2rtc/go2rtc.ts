// The live picture: go2rtc runs beside the app, reads the doorbell through the hub and hands it to
// browsers over WebRTC. Its API listens on this machine only; the app passes offers on.
import { createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import type { HubOptions } from '~/adapters/tapo/talk'

const API = '127.0.0.1:19845'
const RESTART_MS = 3000
const ANSWER_MS = 20_000

/** go2rtc's tapo source takes the cloud password as upper-case SHA-256 (internal/tapo/README.md) */
export const streamSource = (hub: HubOptions) => {
  const hash = createHash('sha256').update(hub.password).digest('hex').toUpperCase()
  // Without the back channel: talking goes its own way (adapters/tapo/talk.ts)
  return `tapo://admin:${hash}@${hub.host}/?deviceId=${hub.deviceId}&subtype=0#backchannel=0`
}

const configFile = (hub: HubOptions, webrtcPort: number) => ({
  api: { listen: API },
  rtsp: { listen: '' },
  webrtc: { listen: `:${webrtcPort}` },
  log: { level: 'warn' },
  streams: { door: streamSource(hub) },
})

export type Go2rtcOptions = {
  binary: string
  dataDir: string
  webrtcPort: number
  onProblem: (problem: string) => void
}

export const startGo2rtc = (hub: HubOptions, options: Go2rtcOptions) => {
  const file = join(options.dataDir, 'go2rtc.json')
  writeFileSync(file, JSON.stringify(configFile(hub, options.webrtcPort)), { mode: 0o600 })
  let stopped = false
  let child: ReturnType<typeof Bun.spawn> | null = null
  let timer: ReturnType<typeof setTimeout> | undefined

  const run = () => {
    try {
      // Its output stays out of the log: it can hold the source with the password hash
      child = Bun.spawn([options.binary, '-config', file], { stdout: 'ignore', stderr: 'ignore' })
    } catch (error) {
      options.onProblem(`go2rtc does not start: ${String(error)}`)
      return
    }
    child.exited.then((code) => {
      if (stopped) return
      options.onProblem(`go2rtc ended with ${code}, starting it again`)
      timer = setTimeout(run, RESTART_MS)
    })
  }
  run()

  return {
    /** The browser's SDP offer in, go2rtc's answer out */
    answer: async (offer: string): Promise<string | null> => {
      const response = await fetch(`http://${API}/api/webrtc?src=door`, {
        method: 'POST',
        headers: { 'content-type': 'application/sdp' },
        body: offer,
        signal: AbortSignal.timeout(ANSWER_MS),
      })
      return response.ok ? response.text() : null
    },
    /** One picture; it also wakes the doorbell, so the stream is there when the page opens */
    snapshot: async (): Promise<Uint8Array<ArrayBuffer> | null> => {
      const response = await fetch(`http://${API}/api/frame.jpeg?src=door`, {
        signal: AbortSignal.timeout(ANSWER_MS),
      })
      return response.ok ? new Uint8Array(await response.arrayBuffer()) : null
    },
    /** Resolves when the port is free again */
    stop: async () => {
      stopped = true
      clearTimeout(timer)
      child?.kill()
      await child?.exited
    },
  }
}

export type Go2rtc = ReturnType<typeof startGo2rtc>
