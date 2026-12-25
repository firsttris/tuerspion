import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { Lock, LockOpen } from 'lucide-react'
import { ActivityList } from '~/components/activity-list'
import { DoorPicture } from '~/components/door-picture'
import { lockLabel } from '~/components/labels'
import { SlideToOpen } from '~/components/slide-to-open'
import { TalkButton } from '~/components/talk-button'
import { Button } from '~/components/ui/button'
import { canCommand, type DoorAction, isRinging } from '~/core/door'
import { doorQuery, useLiveDoor } from '~/lib/door-query'
import { m } from '~/paraglide/messages.js'
import { commandDoor, ringDemo } from '~/server/fn/door'

export const Route = createFileRoute('/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(doorQuery),
  component: DoorPage,
})

function DoorPage() {
  useLiveDoor()
  const { lock, lastRing, now, activity, demo, timeZone } = useSuspenseQuery(doorQuery).data
  const command = useMutation({
    mutationFn: (action: DoorAction) => commandDoor({ data: { action } }),
  })
  const blocked = !canCommand(lock) || command.isPending
  const failed = command.isError || command.data?.ok === false
  const LockIcon = lock === 'locked' ? Lock : LockOpen

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <header className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-strong">{m.app_name()}</h1>
        <p role="status" className="flex items-center gap-2 rounded-full bg-chip px-3 py-1 text-sm">
          <LockIcon size={15} aria-hidden="true" />
          {lockLabel[lock]()}
        </p>
      </header>

      <DoorPicture ringing={isRinging(lastRing, now)} demo={demo} />
      <TalkButton />
      <SlideToOpen disabled={blocked} onOpen={() => command.mutate('open')} />
      <div className="grid grid-cols-2 gap-3">
        <Button disabled={blocked || lock !== 'locked'} onClick={() => command.mutate('unlock')}>
          <LockOpen size={18} aria-hidden="true" />
          {m.action_unlock()}
        </Button>
        <Button disabled={blocked || lock === 'locked'} onClick={() => command.mutate('lock')}>
          <Lock size={18} aria-hidden="true" />
          {m.action_lock()}
        </Button>
      </div>
      {failed ? (
        <p role="alert" className="text-err">
          {m.command_failed()}
        </p>
      ) : null}

      <ActivityList activity={activity} timeZone={timeZone} />
      {demo ? <Button onClick={() => ringDemo()}>{m.demo_ring()}</Button> : null}
    </main>
  )
}
