import { Mic } from 'lucide-react'
import { cn } from '~/lib/cn'
import type { useTalk } from '~/lib/talk'
import { m } from '~/paraglide/messages.js'
import { Button } from './ui/button'

/** Push to talk: the doorbell cannot listen and speak at once */
export const TalkButton = ({ talk }: { talk: ReturnType<typeof useTalk> }) => {
  const talking = talk.state === 'talking'
  const problem =
    talk.state === 'denied' ? m.talk_denied() : talk.state === 'failed' ? m.talk_failed() : null
  return (
    <>
      <Button
        aria-pressed={talking}
        className={cn(
          'min-h-16 touch-none',
          talking && 'border-accent-fill bg-accent-fill text-on-accent hover:bg-accent-fill',
        )}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          talk.start()
        }}
        onPointerUp={talk.stop}
        onPointerCancel={talk.stop}
        onContextMenu={(event) => event.preventDefault()}
        onKeyDown={(event) => {
          if (event.key === ' ' && !event.repeat) talk.start()
        }}
        onKeyUp={talk.stop}
        onBlur={talk.stop}
      >
        <Mic size={22} aria-hidden="true" />
        {talking ? m.talk_active() : m.talk_hold()}
      </Button>
      {problem ? (
        <p role="alert" className="text-err">
          {problem}
        </p>
      ) : null}
    </>
  )
}
