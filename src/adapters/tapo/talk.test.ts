import { createServer, type Server, type Socket } from 'node:net'
import { afterEach, describe, expect, it } from 'vitest'
import { PART_SAMPLES } from '~/core/ts-mux'
import { digestHeader, hashPassword, mediaCipher, parsePairs } from './crypto'
import { openTalkSession, wakeSpeaker } from './talk'

const PASSWORD = 'not-a-real-password'
const CHALLENGE =
  'Digest realm="TP-Link IP-Camera",qop="auth",nonce="abc",opaque="def",algorithm="MD5",encrypt_type="3"'
const KEY_EXCHANGE = 'cipher="AES_128_CBC" username="admin" padding="PKCS7_16" nonce="xyz"'
const cipher = mediaCipher(KEY_EXCHANGE, hashPassword(PASSWORD, '3'))

type Part = { type: string; session: string | null; body: Buffer }
type Seen = { requests: string[]; parts: Part[] }

const field = (head: string, name: string) =>
  new RegExp(`^${name}: ?(.*)$`, 'im').exec(head)?.[1]?.trim() ?? null

/** Takes the parts a client sent off the buffer; an unencrypted one would fail to decrypt */
const takeParts = (buffer: Buffer, parts: Part[]): Buffer => {
  const end = buffer.indexOf('\r\n\r\n')
  if (end < 0) return buffer
  const head = buffer.subarray(0, end).toString()
  const size = Number(field(head, 'Content-Length'))
  if (buffer.length < end + 6 + size) return buffer
  expect(field(head, 'X-If-Encrypt')).toBe('1')
  const body = cipher.decrypt(buffer.subarray(end + 4, end + 4 + size))
  parts.push({
    type: field(head, 'Content-Type') ?? '',
    session: field(head, 'X-Session-Id'),
    body,
  })
  return takeParts(buffer.subarray(end + 6 + size), parts)
}

const answer = (socket: Socket, params: object) => {
  const body = cipher.encrypt(Buffer.from(JSON.stringify({ type: 'response', params })))
  socket.write(
    `----device-stream-boundary--\r\nContent-Type: application/json\r\nX-If-Encrypt: 1\r\nContent-Length: ${body.length}\r\n\r\n`,
  )
  socket.write(body)
}

const authorized = (head: string) => {
  const sent = parsePairs(field(head, 'Authorization') ?? '')
  const expected = digestHeader(
    parsePairs(CHALLENGE),
    hashPassword(PASSWORD, '3'),
    sent.get('cnonce') ?? '',
  )
  return parsePairs(expected).get('response') === sent.get('response')
}

const serveHub = (seen: Seen, talk: object) => (socket: Socket) => {
  let buffer = Buffer.alloc(0)
  let open = false
  socket.on('error', () => {})
  socket.on('data', (chunk: Buffer) => {
    buffer = Buffer.concat([buffer, chunk])
    if (open) {
      const before = seen.parts.length
      buffer = Buffer.from(takeParts(buffer, seen.parts))
      if (seen.parts.slice(before).some((part) => part.body.includes('"talk"')))
        answer(socket, talk)
      return
    }
    const end = buffer.indexOf('\r\n\r\n')
    if (end < 0) return
    const head = buffer.subarray(0, end).toString()
    buffer = Buffer.from(buffer.subarray(end + 4))
    seen.requests.push(head)
    if (!field(head, 'Authorization')) {
      socket.write(
        `HTTP/1.1 401 Unauthorized\r\nWWW-Authenticate: ${CHALLENGE}\r\n\r\nHTTP ERROR 401`,
      )
      return
    }
    open = authorized(head)
    socket.write(
      open
        ? `HTTP/1.1 200 OK\r\nKey-Exchange: ${KEY_EXCHANGE}\r\n\r\n`
        : 'HTTP/1.1 401 Unauthorized\r\n\r\n',
    )
  })
}

let server: Server | undefined
const startHub = async (talk: object = { error_code: 0, session_id: '7' }) => {
  const seen: Seen = { requests: [], parts: [] }
  const hub = createServer(serveHub(seen, talk))
  server = hub
  await new Promise<void>((resolve) => hub.listen(0, '127.0.0.1', resolve))
  const address = hub.address()
  const port = typeof address === 'object' && address ? address.port : 0
  return { seen, options: { host: '127.0.0.1', port, password: PASSWORD, deviceId: 'CHILD' } }
}
const waitFor = async (check: () => boolean) => {
  for (let i = 0; i < 100 && !check(); i += 1) await new Promise((r) => setTimeout(r, 10))
}
afterEach(() => server?.close())

describe('openTalkSession', () => {
  it('opens a talk connection and sends encrypted parts', async () => {
    const { seen, options } = await startHub()
    const session = await openTalkSession(options)
    session.send(new Uint8Array(PART_SAMPLES).fill(1))
    session.close()
    await waitFor(() => seen.parts.length === 3)

    expect(seen.requests[0]).toContain('POST /stream?deviceId=CHILD&type=talk&mode=aec&playerId=')
    expect(seen.parts.map((part) => part.type)).toEqual([
      'application/json',
      'audio/mp2t',
      'application/json',
    ])
    expect(seen.parts[1]).toMatchObject({ session: '7' })
    expect(seen.parts[1]?.body.length).toBe(1504)
    expect(seen.parts[2]?.body.toString()).toContain('"stop"')
  })

  it('reports a wrong password', async () => {
    const { options } = await startHub()
    await expect(openTalkSession({ ...options, password: 'wrong' })).rejects.toThrow('login (401)')
  })

  it('reports a refused talk request', async () => {
    const { options } = await startHub({ error_code: -52 })
    await expect(openTalkSession(options)).rejects.toThrow('refused to talk (-52)')
  })
})

describe('wakeSpeaker', () => {
  it('sends four silent parts', async () => {
    const { seen, options } = await startHub()
    await wakeSpeaker(options, 1)
    await waitFor(() => seen.parts.length === 6)
    expect(seen.parts.filter((part) => part.type === 'audio/mp2t')).toHaveLength(4)
  })
})
