import { createFileRoute } from '@tanstack/react-router'
import { eventStream } from '~/server/event-stream'
import { getRuntime } from '~/server/runtime'

export const Route = createFileRoute('/api/live')({
  server: {
    handlers: {
      GET: ({ request }) => eventStream(getRuntime().current().door.subscribe, request.signal),
    },
  },
})
