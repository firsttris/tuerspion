// Production entry: serves the built client files and hands everything else to the Start handler.
import { join, normalize } from 'node:path'

const clientDir = join(import.meta.dir, 'dist/client')
const { default: app } = (await import(join(import.meta.dir, 'dist/server/server.js'))) as {
  default: {
    fetch: (request: Request, address: string | null) => Promise<Response>
    mayTalk: (request: Request) => boolean
    talkHandlers: Omit<Bun.WebSocketHandler<{ call: null }>, 'data'>
    stop: () => Promise<void>
  }
}

const staticFile = async (pathname: string) => {
  const path = normalize(join(clientDir, pathname))
  if (!path.startsWith(clientDir) || pathname === '/') return null
  const file = Bun.file(path)
  return (await file.exists()) ? file : null
}

const port = Number(process.env.PORT ?? 8095)

const server = Bun.serve<{ call: null }>({
  port,
  hostname: process.env.HOST ?? '0.0.0.0',
  idleTimeout: 0, // the event stream stays open
  websocket: app.talkHandlers,
  async fetch(request, self) {
    const { pathname } = new URL(request.url)
    if (pathname === '/api/talk') {
      if (app.mayTalk(request) && self.upgrade(request, { data: { call: null } })) return undefined
      return new Response(null, { status: 403 })
    }
    const file = await staticFile(pathname)
    if (file) {
      const cache = pathname.startsWith('/assets/')
        ? 'public, max-age=31536000, immutable'
        : 'no-cache'
      return new Response(file, { headers: { 'cache-control': cache } })
    }
    return app.fetch(request, self.requestIP(request)?.address ?? null)
  },
})

console.log(`Türspion listening on http://localhost:${port}`)

/** A stop that hangs still ends the process before the KILL */
const SHUTDOWN_LIMIT = 5000
let stopping = false

/** PID 1 in a container ignores SIGTERM unless it is handled */
const shutdown = async () => {
  if (stopping) return
  stopping = true
  setTimeout(() => process.exit(1), SHUTDOWN_LIMIT).unref()
  await server.stop(true)
  await app.stop()
  process.exit(0)
}
process.on('SIGTERM', () => void shutdown())
process.on('SIGINT', () => void shutdown())
