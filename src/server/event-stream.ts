const HEARTBEAT_MS = 25_000
const encoder = new TextEncoder()

/** A text/event-stream response that says "change" whenever the source does */
export const eventStream = (
  subscribe: (listener: () => void) => () => void,
  signal: AbortSignal,
) => {
  let end = () => {}
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const send = (text: string) => controller.enqueue(encoder.encode(text))
      const leave = subscribe(() => send('event: change\ndata: {}\n\n'))
      const heartbeat = setInterval(() => send(': ping\n\n'), HEARTBEAT_MS)
      end = () => {
        leave()
        clearInterval(heartbeat)
      }
      send('retry: 3000\n\n')
      signal.addEventListener('abort', () => {
        end()
        try {
          controller.close()
        } catch {
          // Already closed by the browser
        }
      })
    },
    cancel: () => end(),
  })
  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      'x-accel-buffering': 'no',
    },
  })
}
