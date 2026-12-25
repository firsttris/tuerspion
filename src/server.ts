import { createStartHandler, defaultStreamHandler } from '@tanstack/react-start/server'
import { isSameOrigin } from './core/auth'
import { paraglideMiddleware } from './paraglide/server.js'
import { getRuntime } from './server/runtime'
import { mayTalk, talkHandlers } from './server/talk-socket'

// The door starts with the server, not with the first request
const runtime = getRuntime()

const startHandler = createStartHandler(defaultStreamHandler)

export default {
  stop: () => runtime.stop(),
  /** For serve.ts, which owns the WebSocket upgrade */
  mayTalk,
  talkHandlers,
  async fetch(request: Request, address: string | null = null) {
    const answer = runtime.auth ? await runtime.auth(request, address) : null
    if (answer) return answer
    if (request.method === 'POST' && !isSameOrigin(request))
      return new Response('Cross-site request refused', { status: 403 })
    return paraglideMiddleware(request, () => startHandler(request))
  },
}
