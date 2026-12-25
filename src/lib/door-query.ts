import { queryOptions, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { getDoor } from '~/server/fn/door'

export const doorQuery = queryOptions({
  queryKey: ['door'],
  queryFn: () => getDoor(),
  // "Someone is ringing" ends by itself, without a change the server would announce
  refetchInterval: 30_000,
})

/** Refetches the door as soon as the server says it changed; the browser reconnects on its own */
export const useLiveDoor = () => {
  const queryClient = useQueryClient()
  useEffect(() => {
    const source = new EventSource('/api/live')
    const refresh = () => queryClient.invalidateQueries({ queryKey: doorQuery.queryKey })
    source.addEventListener('change', refresh)
    // After a break something may have happened unheard
    source.addEventListener('open', refresh)
    return () => source.close()
  }, [queryClient])
}
