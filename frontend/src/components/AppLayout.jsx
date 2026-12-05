import { useEffect, useRef, useState } from 'react'
import { Outlet } from 'react-router'
import Header from './Header.jsx'
import Sidebar from './Sidebar.jsx'

const apiUrl = import.meta.env.VITE_API_URL || 'http://127.0.0.1:3000'

export default function AppLayout() {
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
      <main id="main-content" className="page-container" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  )
}
