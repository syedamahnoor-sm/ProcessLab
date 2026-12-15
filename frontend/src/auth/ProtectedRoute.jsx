import { Navigate, Link, useLocation } from 'react-router'
import Button from '../components/Button.jsx'
import { useAuth } from './useAuth.js'

export default function ProtectedRoute({ children }) {
  const { isLoading, isAuthenticated, authenticationStatus, refreshUser, busy } = useAuth()
  const { pathname, search } = useLocation()
  if (isLoading) return <p role="status">Checking your session...</p>
  if (authenticationStatus === 'unavailable') return (
    <section className="simulation-stack">
      <p role="alert">Account services are temporarily unavailable.</p>
      <Button disabled={busy} onClick={refreshUser}>Try again</Button>
      <Link className="text-link" to="/dashboard">Return to workspace</Link>
    </section>
  )
  return isAuthenticated ? children : <Navigate to="/login" replace state={{ from: pathname + search }} />
}
