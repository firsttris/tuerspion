/**
 * Refuses writes another site sends through a visitor's browser: Sec-Fetch-Site and Origin come
 * with every such request (OWASP, "verifying origin with standard headers").
 */
export const isSameOrigin = (request: { url: string; headers: Headers }) => {
  const site = request.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin' && site !== 'none') return false
  const origin = request.headers.get('origin')
  if (!origin) return true
  const host = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  try {
    return new URL(origin).host === (host ?? new URL(request.url).host)
  } catch {
    return false
  }
}
