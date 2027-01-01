import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import type { FormEvent } from 'react'
import { ConnectionCard } from '~/components/connection-card'
import { Button } from '~/components/ui/button'
import { TextField } from '~/components/ui/field'
import { MIN_PASSWORD } from '~/core/auth'
import { settingsQuery } from '~/lib/settings-query'
import { m } from '~/paraglide/messages.js'
import { addPerson } from '~/server/fn/settings'

export const Route = createFileRoute('/settings')({
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery),
  component: SettingsPage,
})

const CARD = 'flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4'

const fieldsOf = (event: FormEvent<HTMLFormElement>) => {
  event.preventDefault()
  const form = new FormData(event.currentTarget)
  return (name: string) => String(form.get(name) ?? '')
}

function People() {
  const { people } = useSuspenseQuery(settingsQuery).data
  const queryClient = useQueryClient()
  const add = useMutation({
    mutationFn: (data: { name: string; password: string }) => addPerson({ data }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: settingsQuery.queryKey }),
  })
  return (
    <form
      className={CARD}
      onSubmit={(event) => {
        const field = fieldsOf(event)
        add.mutate({ name: field('person'), password: field('person-password') })
        event.currentTarget.reset()
      }}
    >
      <h2 className="font-medium text-strong">{m.settings_people()}</h2>
      <ul className="flex flex-wrap gap-2">
        {people.map((name) => (
          <li key={name} className="rounded-full bg-chip px-3 py-1">
            {name}
          </li>
        ))}
      </ul>
      <TextField name="person" label={m.field_name()} autoComplete="off" required />
      <TextField
        name="person-password"
        type="password"
        label={m.field_password_new()}
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        required
      />
      <Button type="submit" disabled={add.isPending}>
        {m.settings_add()}
      </Button>
      {add.data?.ok === false ? <p role="alert">{m.error_taken()}</p> : null}
    </form>
  )
}

function SettingsPage() {
  const { homeAssistant, doorbell } = useSuspenseQuery(settingsQuery).data
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <header className="flex items-center gap-2">
        <h1 className="flex-1 font-semibold text-lg text-strong">{m.settings_title()}</h1>
        <Link
          to="/"
          className="flex min-h-11 items-center gap-2 rounded-xl bg-accent-fill px-4 font-medium text-on-accent no-underline"
        >
          <ArrowLeft size={18} aria-hidden="true" />
          {m.settings_back()}
        </Link>
      </header>
      <section aria-labelledby="connections" className={CARD}>
        <h2 id="connections" className="font-medium text-strong">
          {m.settings_connections()}
        </h2>
        <ConnectionCard
          secret="homeAssistantToken"
          status={homeAssistant}
          title={m.settings_home_assistant()}
          use={m.settings_home_assistant_use()}
          label={m.settings_token()}
          hint={m.settings_token_hint()}
        />
        <ConnectionCard
          secret="tapoPassword"
          status={doorbell}
          title={m.settings_doorbell()}
          use={m.settings_doorbell_use()}
          label={m.settings_tapo()}
        />
      </section>
      <People />
      <form method="post" action="/auth/logout">
        <Button type="submit" className="w-full">
          {m.settings_logout()}
        </Button>
      </form>
    </main>
  )
}
