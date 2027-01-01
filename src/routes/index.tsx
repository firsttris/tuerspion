import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { Lock, LockOpen, Settings } from 'lucide-react'
import { ActivityList } from '~/components/activity-list'
import { DemoPicture, LivePicture, PictureFrame } from '~/components/door-picture'
import { lockLabel } from '~/components/labels'
import { LightButton } from '~/components/light-button'
import { SlideToOpen } from '~/components/slide-to-open'
import { TalkButton } from '~/components/talk-button'
import { Button } from '~/components/ui/button'
import { canCommand, type DoorAction, isRinging } from '~/core/door'
import { doorQuery, useLiveDoor } from '~/lib/door-query'
import { useTalk } from '~/lib/talk'
import { m } from '~/paraglide/messages.js'
import { commandDoor, ringDemo } from '~/server/fn/door'

export const Route = createFileRoute('/')({
  loader: ({ context }) => context.queryClient.ensureQueryData(doorQuery),
  component: DoorPage,
})

function DoorPage() {
  useLiveDoor()
  const { lock, light, lastRing, now, activity, demo, ready, picture, timeZone } =
    useSuspenseQuery(doorQuery).data
  const talk = useTalk(demo)
  const ringing = isRinging(lastRing, now)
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
        <div className="flex items-center gap-1">
          <p
            role="status"
            className="flex items-center gap-2 rounded-full bg-chip px-3 py-1 text-sm"
          >
            <LockIcon size={15} aria-hidden="true" />
            {lockLabel[lock]()}
          </p>
          <Link
            to="/settings"
            aria-label={m.settings_title()}
            className="grid size-11 place-items-center text-muted"
          >
            <Settings size={20} aria-hidden="true" />
          </Link>
        </div>
      </header>

      {ready ? null : (
        <Link to="/settings" className="rounded-xl border border-accent-fill p-3">
          {m.setup_incomplete()}
        </Link>
      )}
      <PictureFrame ringing={ringing} badge={demo ? m.demo_badge() : undefined}>
        {picture ? (
          <LivePicture quiet={talk.state === 'talking'} />
        ) : (
          <DemoPicture ringing={demo && ringing} />
        )}
        {light === null ? null : <LightButton on={light} />}
      </PictureFrame>
      <TalkButton talk={talk} />
      <SlideToOpen disabled={blocked} onOpen={() => command.mutate('open')} />
      <div className="grid grid-cols-2 gap-3">
        <Button
          disabled={blocked || lock !== 'locked'}
          onClick={() => {
            if (window.confirm(m.unlock_confirm())) command.mutate('unlock')
          }}
        >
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
