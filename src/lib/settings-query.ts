import { queryOptions } from '@tanstack/react-query'
import { getSettings } from '~/server/fn/settings'

export const settingsQuery = queryOptions({
  queryKey: ['settings'],
  queryFn: () => getSettings(),
  // A new connection needs a moment, and one can break while the page is open
  refetchInterval: 5000,
})
