import type { ReactNode } from 'react'
import { z } from 'zod'
import { m } from '~/paraglide/messages.js'
import { Button } from './ui/button'

export const accountSearch = z.object({
  error: z
    .enum(['wrong', 'throttled', 'name', 'too_short', 'too_long'])
    .optional()
    .catch(undefined),
})

const ERRORS = {
  wrong: m.error_wrong,
  throttled: m.error_throttled,
  name: m.error_name,
  too_short: m.error_too_short,
  too_long: m.error_too_long,
}

/** A plain form (src/server/auth.ts answers it), so signing in needs no JavaScript */
export const AccountForm = ({
  title,
  action,
  submit,
  error,
  children,
}: {
  title: string
  action: string
  submit: string
  error?: keyof typeof ERRORS
  children: ReactNode
}) => (
  <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 p-6">
    <header className="flex items-center gap-3">
      <img src="/favicon.svg" alt="" className="size-10" />
      <h1 className="font-semibold text-strong text-xl">{title}</h1>
    </header>
    <form method="post" action={action} className="flex flex-col gap-4">
      {children}
      {error ? (
        <p role="alert" className="text-err">
          {ERRORS[error]()}
        </p>
      ) : null}
      <Button
        type="submit"
        className="border-accent-fill bg-accent-fill text-on-accent hover:bg-accent-fill"
      >
        {submit}
      </Button>
    </form>
  </main>
)
