import { Bell, DoorOpen, Lock, LockOpen } from 'lucide-react'
import type { Activity } from '~/db/store'
import { m } from '~/paraglide/messages.js'
import { getLocale } from '~/paraglide/runtime.js'
import { activityLabel } from './labels'

const ICONS = { ring: Bell, open: DoorOpen, unlock: LockOpen, lock: Lock }

const timeLabel = (at: number, timeZone: string) =>
  new Intl.DateTimeFormat(getLocale(), {
    timeZone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(at)

export const ActivityList = ({
  activity,
  timeZone,
}: {
  activity: readonly Activity[]
  timeZone: string
}) => (
  <section aria-labelledby="activity" className="flex flex-col gap-2">
    <h2 id="activity" className="text-sm font-medium text-muted">
      {m.activity_title()}
    </h2>
    {activity.length === 0 ? <p className="text-muted">{m.activity_empty()}</p> : null}
    <ul className="divide-y divide-line rounded-xl border border-line bg-surface empty:hidden">
      {activity.slice(0, 8).map(({ id, at, kind, ok, person }) => {
        const Icon = ICONS[kind]
        return (
          <li key={id} className="flex items-center gap-3 px-4 py-3">
            <Icon size={18} aria-hidden="true" className="text-muted" />
            <span className="flex-1">
              {activityLabel[kind]()}
              {person ? <span className="text-muted"> · {person}</span> : null}
              {ok ? null : <span className="text-err"> · {m.activity_failed()}</span>}
            </span>
            <time dateTime={new Date(at).toISOString()} className="text-sm text-muted tabular-nums">
              {timeLabel(at, timeZone)}
            </time>
          </li>
        )
      })}
    </ul>
  </section>
)
