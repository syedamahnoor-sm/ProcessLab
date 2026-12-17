import { Link } from 'react-router'
import { useAuth } from './useAuth.js'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import { initials } from './initials.js'

export default function AccountLinks({ onNavigate, variant = 'public' }) {
  const { user, logout, busy, isLoading, logoutError } = useAuth()
  if (isLoading) return <span className="account-checking" role="status">Checking session...</span>
  return (
    <div className="account-links" data-variant={variant}>
      {user ? <>
        <span className="account-identity">
          <span className="avatar" aria-hidden="true">{initials(user.name)}</span>
          <span className="account-name"><strong>{user.name}</strong><small>Signed in</small></span>
        </span>
        <Button className={variant === 'shell' ? 'button-ghost account-signout' : 'button-secondary'} disabled={busy} onClick={logout}>
          <Icon name="logout" size={16} />Sign out
        </Button>
        {logoutError && <span role="alert" className="account-error">{logoutError}</span>}
      </> : <>
        <Link className="account-signin" to="/login" onClick={onNavigate}>Sign in</Link>
        <Button to="/register" onClick={onNavigate} className={variant === 'shell' ? 'button-accent' : ''}>Create account</Button>
      </>}
    </div>
  )
}
