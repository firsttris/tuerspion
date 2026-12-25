import { createFileRoute } from '@tanstack/react-router'
import { getRuntime } from '~/server/runtime'

export const Route = createFileRoute('/snapshot/$name')({
  server: {
    handlers: {
      GET: ({ params }) => {
        const picture = getRuntime().current().snapshot(params.name)
        return picture
          ? new Response(picture, {
              headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, no-store' },
            })
          : new Response(null, { status: 404 })
      },
    },
  },
})
