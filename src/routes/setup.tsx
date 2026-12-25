import { createFileRoute } from '@tanstack/react-router'
import { AccountForm, accountSearch } from '~/components/account-form'
import { TextField } from '~/components/ui/field'
import { MIN_PASSWORD } from '~/core/auth'
import { m } from '~/paraglide/messages.js'

export const Route = createFileRoute('/setup')({
  validateSearch: accountSearch,
  component: SetupPage,
})

function SetupPage() {
  const { error } = Route.useSearch()
  return (
    <AccountForm
      title={m.setup_title()}
      action="/auth/setup"
      submit={m.setup_submit()}
      error={error}
    >
      <TextField
        name="code"
        label={m.setup_code()}
        hint={m.setup_code_hint()}
        autoComplete="off"
        autoCapitalize="none"
        required
      />
      <TextField name="name" label={m.field_name()} autoComplete="username" required />
      <TextField
        name="password"
        type="password"
        label={m.field_password_new()}
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        required
      />
    </AccountForm>
  )
}
