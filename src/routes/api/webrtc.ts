import { createFileRoute } from '@tanstack/react-router'
import { getRuntime } from '~/server/runtime'

const MAX_OFFER = 50_000

export const Route = createFileRoute('/api/webrtc')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const offer = await request.text()
        if (offer.length > MAX_OFFER) return new Response(null, { status: 413 })
        const { current, log } = getRuntime()
        const answer = await current()
          .go2rtc?.answer(offer)
          .catch((error) => {
            log.warn({ err: error }, 'no live picture')
            return null
          })
        return answer
          ? new Response(answer, { headers: { 'content-type': 'application/sdp' } })
          : new Response(null, { status: 502 })
      },
    },
  },
})
