import { Mic } from 'lucide-react'
import { useState } from 'react'
import { cn } from '~/lib/cn'
import { m } from '~/paraglide/messages.js'
import { Button } from './ui/button'

/** Push to talk: the doorbell cannot listen and speak at once */
export const TalkButton = () => {
  const [talking, setTalking] = useState(false)
  const stop = () => setTalking(false)
  return (
    <Button
      aria-pressed={talking}
      className={cn(
        'touch-none',
        talking && 'border-accent-fill bg-accent-fill text-on-accent hover:bg-accent-fill',
      )}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        setTalking(true)
      }}
      onPointerUp={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key === ' ') setTalking(true)
      }}
      onKeyUp={stop}
      onBlur={stop}
    >
      <Mic size={20} aria-hidden="true" />
      {talking ? m.talk_active() : m.talk_hold()}
    </Button>
  )
}
