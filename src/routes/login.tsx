import { createFileRoute } from '@tanstack/react-router'
import { AccountForm, accountSearch } from '~/components/account-form'
import { TextField } from '~/components/ui/field'
import { m } from '~/paraglide/messages.js'

export const Route = createFileRoute('/login')({
  validateSearch: accountSearch,
  component: LoginPage,
})

function LoginPage() {
  const { error } = Route.useSearch()
  return (
    <AccountForm
      title={m.login_title()}
      action="/auth/login"
      submit={m.login_submit()}
      error={error}
    >
      <TextField name="name" label={m.field_name()} autoComplete="username" required />
      <TextField
        name="password"
        type="password"
        label={m.field_password()}
        autoComplete="current-password"
        required
      />
    </AccountForm>
  )
}
