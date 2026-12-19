import { Navigate, Link, useLocation } from 'react-router'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import { useAuth } from './useAuth.js'

export default function ProtectedRoute({ children }) {
  const { isLoading, isAuthenticated, authenticationStatus, refreshUser, busy } = useAuth()
  const { pathname, search } = useLocation()
  if (isLoading) return <p role="status" className="loading-status">Checking your session...</p>
  if (authenticationStatus === 'unavailable') return (
    <section className="notice" data-tone="warn">
      <Icon name="alert" size={20} />
      <div className="notice-body">
        <p role="alert">Account services are temporarily unavailable.</p>
        <div>
          <Button className="button-secondary button-sm" disabled={busy} onClick={refreshUser}><Icon name="refresh" size={15} />Try again</Button>
          <Link className="text-link" to="/dashboard">Return to workspace</Link>
        </div>
      </div>
    </section>
  )
  return isAuthenticated ? children : <Navigate to="/login" replace state={{ from: pathname + search }} />
}
