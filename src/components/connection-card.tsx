import { useMutation, useQueryClient } from '@tanstack/react-query'
import { CircleAlert, CircleCheck } from 'lucide-react'
import { useState } from 'react'
import { cn } from '~/lib/cn'
import { m } from '~/paraglide/messages.js'
import { type ConnectionStatus, updateSecrets } from '~/server/fn/settings'
import { Button } from './ui/button'
import { TextField } from './ui/field'

const STATUS: Record<ConnectionStatus, { text: () => string; good: boolean }> = {
  connected: { text: m.status_connected, good: true },
  stored: { text: m.status_stored, good: true },
  problem: { text: m.status_problem, good: false },
  missing: { text: m.status_missing, good: false },
}

/** Says what is set up; the field for the secret only shows when there is something to enter */
export const ConnectionCard = ({
  secret,
  status,
  title,
  use,
  label,
  hint,
}: {
  secret: 'homeAssistantToken' | 'tapoPassword'
  status: ConnectionStatus
  title: string
  use: string
  label: string
  hint?: string
}) => {
  const queryClient = useQueryClient()
  const [changing, setChanging] = useState(false)
  const save = useMutation({
    mutationFn: (value: string) => updateSecrets({ data: { [secret]: value } }),
    onSuccess: () => {
      setChanging(false)
      return queryClient.invalidateQueries()
    },
  })
  const { text, good } = STATUS[status]
  const Icon = good ? CircleCheck : CircleAlert
  const editing = changing || status === 'missing'
  return (
    <div className="flex flex-col gap-3 border-line border-t pt-4">
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-medium text-strong">{title}</h3>
          <p className="text-muted text-sm">{use}</p>
          <p
            className={cn(
              'mt-1 flex items-center gap-1.5 font-medium text-sm',
              good ? 'text-ok' : 'text-err',
            )}
          >
            <Icon size={17} aria-hidden="true" />
            {text()}
          </p>
        </div>
        {status === 'missing' ? null : (
          <Button
            aria-expanded={changing}
            aria-label={`${title}: ${changing ? m.settings_cancel() : m.settings_change()}`}
            onClick={() => setChanging(!changing)}
          >
            {changing ? m.settings_cancel() : m.settings_change()}
          </Button>
        )}
      </div>
      {editing ? (
        <form
          className="flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            save.mutate(String(new FormData(event.currentTarget).get(secret) ?? ''))
          }}
        >
          <TextField
            name={secret}
            type="password"
            label={label}
            hint={hint}
            autoComplete="off"
            required
          />
          <Button type="submit" disabled={save.isPending}>
            {m.settings_save()}
          </Button>
          {save.isError ? (
            <p role="alert" className="text-err">
              {m.page_error()}
            </p>
          ) : null}
        </form>
      ) : null}
    </div>
  )
}
