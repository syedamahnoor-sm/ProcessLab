export const apiUrl = import.meta.env?.VITE_API_URL ||
  (import.meta.env?.PROD ? window.location.origin : 'http://localhost:3000')

export function authMessage(status) {
  switch (status) {
    case 400: return 'Check your details and try again.'
    case 401: return 'Incorrect email or password.'
    case 403: return 'This site cannot submit account requests. Check the site address.'
    case 409: return 'Unable to create this account. Try signing in instead.'
    case 429: return 'Too many attempts. Try again in 15 minutes.'
    case 503: return 'Account services are temporarily unavailable. You can continue as a guest.'
    default: return 'We could not reach account services. Please try again.'
  }
}

export async function request(action, data, signal) {
  try {
    const response = await fetch(new URL('/api/auth/' + action, apiUrl), {
      method: action === 'me' ? 'GET' : 'POST',
      credentials: 'include',
      signal: AbortSignal.any([AbortSignal.timeout(15000), ...(signal ? [signal] : [])]),
      headers: data ? { 'Content-Type': 'application/json' } : {},
      body: JSON.stringify(data),
    })
    if (action === 'me' && response.status === 401) return { status: 'guest' }
    if (!response.ok) return { status: 'error', error: authMessage(response.status) }
    const result = await response.json()
    if (action === 'logout' && result?.message === 'Signed out.') return { status: 'guest' }
    const user = result?.user
    if (action !== 'logout' && [user?.id, user?.email, user?.name].every(v => typeof v === 'string' && v.trim())) {
      return { status: 'authenticated', user: { id: user.id, email: user.email, name: user.name } }
    }
  } catch {
    // Never forward network diagnostics or raw response content to a form.
  }
  return { status: 'error', error: authMessage(0) }
}
