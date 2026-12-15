import { useCallback, useEffect, useRef, useState } from 'react'
import { AuthContext } from './useAuth.js'
import { request } from './api.js'

export default function AuthProvider({ children }) {
  const [session, setSession] = useState({ status: 'loading' })
  const [busy, setBusy] = useState(false)
  const active = useRef(null)
  const expire = useCallback(owner => {
    setSession(current => current.user?.id === owner ? { status: 'guest', expired: true } : current)
  }, [])

  async function perform(action, data) {
    if (active.current?.action && active.current.action !== 'me') return 'Please wait for the current request.'
    active.current?.controller.abort()
    const controller = new AbortController()
    active.current = { action, controller }
    setBusy(true)
    const result = await request(action, data, controller.signal)
    if (controller.signal.aborted) return
    active.current = null
    setBusy(false)
    if (!result.error) setSession(result)
    else if (action === 'me') setSession({ status: 'unavailable' })
    else if (action === 'logout') {
      setSession(previous => ({ ...previous, logoutError: 'Sign out failed. Try again.' }))
    }
    return result.error
  }

  useEffect(() => {
    let mounted = true
    queueMicrotask(() => { if (mounted) perform('me') })
    return () => {
      mounted = false
      active.current?.controller.abort()
    }
  }, [])

  return (
    <AuthContext.Provider value={{
      user: session.user, authenticationStatus: session.status, isAuthenticated: Boolean(session.user),
      isLoading: session.status === 'loading', busy, expire, expired: session.expired, logoutError: session.logoutError,
      register: data => perform('register', data), login: data => perform('login', data),
      logout: () => perform('logout'), refreshUser: () => perform('me'),
    }}>
      {children}
    </AuthContext.Provider>
  )
}
