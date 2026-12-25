import { createStartHandler, defaultStreamHandler } from '@tanstack/react-start/server'
import { isSameOrigin } from './core/same-origin'
import { paraglideMiddleware } from './paraglide/server.js'
import { getRuntime } from './server/runtime'

// The door starts with the server, not with the first request
getRuntime()

const startHandler = createStartHandler(defaultStreamHandler)

export default {
  stop: async () => {},
  async fetch(request: Request) {
    const writes = request.method !== 'GET' && request.method !== 'HEAD'
    if (writes && !isSameOrigin(request))
      return new Response('Cross-site request refused', { status: 403 })
    return paraglideMiddleware(request, () => startHandler(request))
  },
}
