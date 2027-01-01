import { m } from '~/paraglide/messages.js'

const MessagePage = ({ text }: { text: string }) => (
  <main className="mx-auto flex max-w-md flex-col gap-4 p-6">
    <p>{text}</p>
    <a href="/">{m.page_home()}</a>
  </main>
)

export const ErrorPage = () => <MessagePage text={m.page_error()} />
export const PageNotFound = () => <MessagePage text={m.page_missing()} />
