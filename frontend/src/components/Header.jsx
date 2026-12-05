import Button from './Button.jsx'

export default function Header({ menuOpen, menuButton, onToggleMenu, apiStatus }) {
  return (
    <header className="app-header">
      <div className="header-content">
        <Button
          ref={menuButton}
          className="menu-button"
          aria-expanded={menuOpen}
          aria-controls="application-sidebar"
          onClick={onToggleMenu}
        >
          <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <path d={menuOpen ? 'm5 5 10 10M15 5 5 15' : 'M3 5h14M3 10h14M3 15h14'} />
          </svg>
          {menuOpen ? 'Close menu' : 'Menu'}
        </Button>
        <span className="header-label">Lab workspace</span>
        <span className="mobile-brand"><img src="/processlab.svg" width="24" height="24" alt="" />ProcessLab</span>
        <span className="api-status" role="status" data-status={apiStatus}>{apiStatus}</span>
      </div>
    </header>
  )
}
