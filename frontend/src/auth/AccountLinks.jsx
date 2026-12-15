import { Link } from 'react-router'
import { useAuth } from './useAuth.js'
import Button from '../components/Button.jsx'

export default function AccountLinks({ onNavigate }) {
  const { user, logout, busy, isLoading, logoutError } = useAuth()
  if (isLoading) return <span>Checking session...</span>
  return (
    <div className="account-links">
      {user ? <>
        <strong>{user.name}</strong>
        <Button className="button-secondary" disabled={busy} onClick={logout}>Sign out</Button>
        {logoutError && <span role="alert">{logoutError}</span>}
      </> : <>
        <Link to="/login" onClick={onNavigate}>Sign in</Link>
        <Button to="/register" onClick={onNavigate}>Create account</Button>
      </>}
    </div>
  )
}
