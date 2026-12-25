import { queryOptions, useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { createFileRoute, Link } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import type { FormEvent } from 'react'
import { Button } from '~/components/ui/button'
import { TextField } from '~/components/ui/field'
import { MIN_PASSWORD } from '~/core/auth'
import { m } from '~/paraglide/messages.js'
import { addPerson, getSettings, updateSecrets } from '~/server/fn/settings'

const settingsQuery = queryOptions({ queryKey: ['settings'], queryFn: () => getSettings() })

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

const storedHint = (stored: boolean) => (stored ? m.settings_stored() : m.settings_missing())

function Connections() {
  const settings = useSuspenseQuery(settingsQuery).data
  const queryClient = useQueryClient()
  const save = useMutation({
    mutationFn: (data: { homeAssistantToken: string; tapoPassword: string }) =>
      updateSecrets({ data }),
    onSuccess: () => queryClient.invalidateQueries(),
  })
  return (
    <form
      className={CARD}
      onSubmit={(event) => {
        const field = fieldsOf(event)
        save.mutate({ homeAssistantToken: field('token'), tapoPassword: field('tapo') })
        event.currentTarget.reset()
      }}
    >
      <h2 className="font-medium text-strong">{m.settings_connections()}</h2>
      <TextField
        name="token"
        type="password"
        label={m.settings_token()}
        hint={`${storedHint(settings.homeAssistantToken)} ${m.settings_token_hint()}`}
        autoComplete="off"
      />
      <TextField
        name="tapo"
        type="password"
        label={m.settings_tapo()}
        hint={storedHint(settings.tapoPassword)}
        autoComplete="off"
      />
      <Button type="submit" disabled={save.isPending}>
        {m.settings_save()}
      </Button>
      {save.isSuccess ? <p role="status">{m.settings_saved()}</p> : null}
      {save.isError ? <p role="alert">{m.page_error()}</p> : null}
    </form>
  )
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
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 p-4">
      <header className="flex items-center gap-2">
        <Link
          to="/"
          aria-label={m.settings_back()}
          className="grid size-11 place-items-center text-ink"
        >
          <ArrowLeft size={20} aria-hidden="true" />
        </Link>
        <h1 className="font-semibold text-lg text-strong">{m.settings_title()}</h1>
      </header>
      <Connections />
      <People />
      <form method="post" action="/auth/logout">
        <Button type="submit" className="w-full">
          {m.settings_logout()}
        </Button>
      </form>
    </main>
  )
}
