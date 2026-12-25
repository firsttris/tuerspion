// Speaks through a doorbell behind a Tapo H200 hub. Three things the hub never complains about, but
// without which the doorbell stays silent (found by nell96-au/tapo-hub-talk, confirmed on a D230):
// the connection is opened as type=talk, every part is encrypted, and a first session after a
// pause only wakes the speaker.
import { randomBytes, randomUUID } from 'node:crypto'
import { connect, type Socket } from 'node:net'
import { setTimeout as sleep } from 'node:timers/promises'
import { z } from 'zod'
import { ALAW_SILENCE } from '~/core/alaw'
import { muxPart, PART_MS, PART_SAMPLES, PTS_STEP } from '~/core/ts-mux'
import { type ByteReader, createByteReader } from './byte-reader'
import { digestHeader, hashPassword, type MediaCipher, mediaCipher, parsePairs } from './crypto'

const CLIENT_BOUNDARY = '--client-stream-boundary--'
const DEVICE_BOUNDARY = '--device-stream-boundary--'
const TIMEOUT_MS = 10_000
const WAKE_PARTS = 4

export type HubOptions = { host: string; port?: number; password: string; deviceId: string }

export type TalkSession = {
  /** Sends one part of 960 A-law samples; the caller keeps the pace of 120 ms */
  send: (alaw: Uint8Array) => void
  close: () => void
}

const answerSchema = z.object({
  params: z.object({
    error_code: z.number().optional(),
    session_id: z.union([z.string(), z.number()]).optional(),
  }),
})

const parseHeaders = (block: string) =>
  new Map(
    block.split('\r\n').flatMap((line) => {
      const colon = line.indexOf(':')
      return colon < 1
        ? []
        : [[line.slice(0, colon).trim().toLowerCase(), line.slice(colon + 1).trim()] as const]
    }),
  )

const readHead = async (reader: ByteReader) => {
  const text = (await reader.until('\r\n\r\n')).toString('latin1')
  // The body of the 401 ("HTTP ERROR 401") can stand right before the next status line
  const status = Number(/HTTP\/\d(?:\.\d)? (\d{3})/.exec(text)?.[1] ?? 0)
  return { status, headers: parseHeaders(text) }
}

const login = async (socket: Socket, reader: ByteReader, options: HubOptions) => {
  const playerId = randomUUID()
  const query = new URLSearchParams({
    deviceId: options.deviceId,
    type: 'talk',
    mode: 'aec',
    playerId,
  })
  const request = (authorization?: string) =>
    [
      `POST /stream?${query} HTTP/1.1`,
      `Content-Type: multipart/mixed;boundary=${CLIENT_BOUNDARY}`,
      'Connection: keep-alive',
      'Content-Length: -1',
      `X-Client-UUID: ${playerId}`,
      ...(authorization ? [`Authorization: ${authorization}`] : []),
      '\r\n',
    ].join('\r\n')

  socket.write(request())
  const challenge = parsePairs((await readHead(reader)).headers.get('www-authenticate') ?? '')
  const passwordHash = hashPassword(options.password, challenge.get('encrypt_type'))
  socket.write(request(digestHeader(challenge, passwordHash, randomBytes(24).toString('hex'))))
  const { status, headers } = await readHead(reader)
  if (status !== 200) throw new Error(`the hub refused the login (${status})`)
  return mediaCipher(headers.get('key-exchange') ?? '', passwordHash)
}

const writePart = (
  socket: Socket,
  cipher: MediaCipher,
  type: string,
  body: Uint8Array,
  session?: string,
) => {
  const data = cipher.encrypt(body)
  const head = [
    `--${CLIENT_BOUNDARY}`,
    `Content-Type: ${type}`,
    'X-If-Encrypt: 1',
    ...(session ? [`X-Session-Id: ${session}`] : []),
    `Content-Length: ${data.length}`,
    '\r\n',
  ].join('\r\n')
  socket.write(Buffer.concat([Buffer.from(head), data, Buffer.from('\r\n')]))
}

const readSessionId = async (reader: ByteReader, cipher: MediaCipher): Promise<string> => {
  for (;;) {
    await reader.until(DEVICE_BOUNDARY)
    const headers = parseHeaders((await reader.until('\r\n\r\n')).toString('latin1'))
    const raw = await reader.exactly(Number(headers.get('content-length') ?? 0))
    if (headers.get('content-type') !== 'application/json') continue
    const json = headers.get('x-if-encrypt') === '1' ? cipher.decrypt(raw) : raw
    const { params } = answerSchema.parse(JSON.parse(json.toString()))
    if (params.error_code) throw new Error(`the hub refused to talk (${params.error_code})`)
    if (params.session_id !== undefined) return String(params.session_id)
  }
}

const json = (value: unknown) => Buffer.from(JSON.stringify(value))

export const openTalkSession = async (options: HubOptions): Promise<TalkSession> => {
  const socket = connect(options.port ?? 8800, options.host)
  socket.setNoDelay(true)
  const reader = createByteReader(socket)
  const timer = setTimeout(() => socket.destroy(new Error('the hub did not answer')), TIMEOUT_MS)
  try {
    const cipher = await login(socket, reader, options)
    const start = { type: 'request', seq: 1, params: { talk: { mode: 'aec' }, method: 'get' } }
    writePart(socket, cipher, 'application/json', json(start))
    const session = await readSessionId(reader, cipher)
    let pts = Date.now()
    return {
      send: (alaw) => {
        writePart(socket, cipher, 'audio/mp2t', muxPart(alaw, pts), session)
        pts += PTS_STEP
      },
      // The hub never answers the stop, so nothing waits for it
      close: () => {
        const stop = { type: 'request', seq: 2, params: { stop: 'null', method: 'do' } }
        if (socket.writable) writePart(socket, cipher, 'application/json', json(stop), session)
        socket.end()
      },
    }
  } catch (error) {
    socket.destroy()
    throw error
  } finally {
    clearTimeout(timer)
  }
}

/** A short silent session: the speaker sleeps, and the first session after a pause is lost */
export const wakeSpeaker = async (options: HubOptions, partMs = PART_MS) => {
  const session = await openTalkSession(options)
  const silence = new Uint8Array(PART_SAMPLES).fill(ALAW_SILENCE)
  for (let part = 0; part < WAKE_PARTS; part += 1) {
    session.send(silence)
    await sleep(partMs)
  }
  session.close()
}
