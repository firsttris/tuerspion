// The hub's media port (8800): HTTP digest login with a hashed cloud password, then AES for every
// part. After pytapo's media_stream/session.py and crypto.py.
import { createCipheriv, createDecipheriv, createHash } from 'node:crypto'

const md5 = (text: string) => createHash('md5').update(text).digest()

/** `key="value"` pairs of WWW-Authenticate and Key-Exchange */
export const parsePairs = (header: string): Map<string, string> =>
  new Map(
    [...header.matchAll(/([\w-]+)=(?:"([^"]*)"|([^\s,]+))/g)].map((match) => [
      match[1] ?? '',
      match[2] ?? match[3] ?? '',
    ]),
  )

/** The hub says with encrypt_type="3" that it wants SHA-256; older firmware takes MD5 */
export const hashPassword = (password: string, encryptType: string | undefined) =>
  createHash(encryptType === '3' ? 'sha256' : 'md5')
    .update(password)
    .digest('hex')
    .toUpperCase()

export const digestHeader = (
  challenge: ReadonlyMap<string, string>,
  passwordHash: string,
  cnonce: string,
) => {
  const realm = challenge.get('realm') ?? ''
  const nonce = challenge.get('nonce') ?? ''
  const user = md5(`admin:${realm}:${passwordHash}`).toString('hex')
  // The hub signs the bare path, without the query
  const target = md5('POST:/stream').toString('hex')
  const response = md5(`${user}:${nonce}:00000001:${cnonce}:auth:${target}`).toString('hex')
  return (
    `Digest username="admin",realm="${realm}",uri="/stream",algorithm=MD5,nonce="${nonce}",` +
    `nc=00000001,cnonce="${cnonce}",qop=auth,response="${response}",` +
    `opaque="${challenge.get('opaque') ?? ''}"`
  )
}

export type MediaCipher = {
  encrypt: (data: Uint8Array) => Buffer
  decrypt: (data: Uint8Array) => Buffer
}

/** AES-128-CBC; every part starts again with the same IV */
export const mediaCipher = (keyExchange: string, passwordHash: string): MediaCipher => {
  const pairs = parsePairs(keyExchange)
  const nonce = pairs.get('nonce')
  const username = pairs.get('username')
  if (!nonce || !username) throw new Error('the hub sent no key exchange')
  if (username === 'none') throw new Error('media encryption is off on the hub')
  const key = md5(`${nonce}:${passwordHash}`)
  const iv = md5(`${username}:${nonce}`)
  const run = (cipher: ReturnType<typeof createCipheriv | typeof createDecipheriv>) => {
    return (data: Uint8Array) => Buffer.concat([cipher.update(data), cipher.final()])
  }
  return {
    encrypt: (data) => run(createCipheriv('aes-128-cbc', key, iv))(data),
    decrypt: (data) => run(createDecipheriv('aes-128-cbc', key, iv))(data),
  }
}
