import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Lightbulb, LightbulbOff } from 'lucide-react'
import { cn } from '~/lib/cn'
import { doorQuery } from '~/lib/door-query'
import { m } from '~/paraglide/messages.js'
import { switchLight } from '~/server/fn/door'

/** The lamp goes off by itself after the time set in the doorbell */
export const LightButton = ({ on }: { on: boolean }) => {
  const queryClient = useQueryClient()
  const light = useMutation({
    mutationFn: (next: boolean) => switchLight({ data: { on: next } }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: doorQuery.queryKey }),
  })
  const Icon = on ? Lightbulb : LightbulbOff
  return (
    <button
      type="button"
      aria-pressed={on}
      disabled={light.isPending}
      className={cn(
        'absolute bottom-3 left-3 flex min-h-11 items-center gap-2 rounded-full px-4 text-sm disabled:opacity-60',
        on ? 'bg-accent-fill text-on-accent' : 'bg-black/60 text-white',
      )}
      onClick={() => light.mutate(!on)}
    >
      <Icon size={18} aria-hidden="true" />
      {light.isError ? m.light_failed() : on ? m.light_on() : m.light_off()}
    </button>
  )
}
