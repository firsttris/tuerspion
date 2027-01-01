// The browser's side of talking: a WebSocket that carries samples. "end" is the last word.
import type { ServerWebSocket } from 'bun'
import { isSameOrigin } from '~/core/auth'
import { getRuntime } from './runtime'

type Call = NonNullable<
  ReturnType<ReturnType<typeof import('./talk-line').createTalkLine>['start']>
>
export type TalkData = { call: Call | null }

/** WebSockets bring no CORS check of their own, so the origin is checked here */
export const mayTalk = (request: Request) =>
  request.headers.get('origin') !== null &&
  isSameOrigin(request) &&
  getRuntime().person(request) !== null

export const talkHandlers = {
  maxPayloadLength: 64 * 1024,
  open: (ws: ServerWebSocket<TalkData>) => {
    const { log, current } = getRuntime()
    ws.data.call =
      current().talk?.start((problem) => {
        if (problem) log.warn(`talking failed: ${problem}`)
        ws.close(problem ? 4000 : 1000)
      }) ?? null
    if (!ws.data.call) ws.close(4001)
  },
  message: (ws: ServerWebSocket<TalkData>, data: string | Buffer) => {
    if (typeof data === 'string') ws.data.call?.finish()
    else if (data.length % 2 === 0) ws.data.call?.push(new Int16Array(Uint8Array.from(data).buffer))
  },
  close: (ws: ServerWebSocket<TalkData>) => ws.data.call?.finish(),
}
