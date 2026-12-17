import { Suspense, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { apiUrl } from '../auth/api.js'
import { useAuth } from '../auth/useAuth.js'
import Header from './Header.jsx'
import Icon from './Icon.jsx'
import Sidebar from './Sidebar.jsx'

export default function AppLayout() {
  const { state } = useLocation()
  const { user } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [apiStatus, setApiStatus] = useState('Checking API')
  const menuButton = useRef(null)

  useEffect(() => {
    const controller = new AbortController()

    async function checkHealth() {
      try {
        const response = await fetch(new URL('/api/health', apiUrl), {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error('Health request failed')
        const health = await response.json()
        setApiStatus(health.status === 'ok' ? 'API connected' : 'API unavailable')
      } catch {
        if (!controller.signal.aborted) setApiStatus('API unavailable')
      }
    }

    checkHealth()
    return () => controller.abort()
  }, [])

  function closeMenu() {
    setMenuOpen(false)
    if (menuButton.current?.getClientRects().length) menuButton.current.focus()
  }

  return (
    <div className="app-layout" onKeyDown={(event) => {
      if (event.key === 'Escape' && menuOpen) closeMenu()
    }}>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header
        menuOpen={menuOpen}
        menuButton={menuButton}
        onToggleMenu={() => setMenuOpen(!menuOpen)}
        apiStatus={apiStatus}
      />
      <Sidebar open={menuOpen} onNavigate={closeMenu} />
      {menuOpen && <button type="button" className="drawer-backdrop" tabIndex={-1} aria-label="Close menu" onClick={closeMenu} />}
      <main id="main-content" className="page-container" tabIndex={-1}>
        {user && state?.signedIn && <p role="status" className="session-notice"><Icon name="check" size={16} />Signed in as {user.name}</p>}
        <Suspense fallback={<p role="status" className="loading-status">Loading page…</p>}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  )
}
