import { useState } from 'react'
import { cn } from '~/lib/cn'
import { m } from '~/paraglide/messages.js'

/** Past this point letting go opens the door; before it the handle slides back */
const ENOUGH = 92

export const SlideToOpen = ({ disabled, onOpen }: { disabled: boolean; onOpen: () => void }) => {
  const [value, setValue] = useState(0)
  const release = () => {
    if (value >= ENOUGH && !disabled) onOpen()
    setValue(0)
  }
  return (
    <div
      className={cn(
        'relative h-16 rounded-2xl bg-accent-fill text-on-accent',
        disabled && 'opacity-50',
      )}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 grid place-items-center pl-10 font-semibold"
        style={{ opacity: 1 - value / 70 }}
      >
        {m.slide_hint()}
      </span>
      <input
        type="range"
        className="slide absolute inset-1 h-14 w-[calc(100%-0.5rem)]"
        aria-label={m.action_open()}
        min={0}
        max={100}
        value={value}
        disabled={disabled}
        onChange={(event) => setValue(Number(event.target.value))}
        onPointerUp={release}
        onKeyUp={(event) => {
          if (event.key === 'Enter') release()
        }}
        onPointerCancel={() => setValue(0)}
        onBlur={() => setValue(0)}
      />
    </div>
  )
}
