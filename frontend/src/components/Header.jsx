import Button from './Button.jsx'
import Icon from './Icon.jsx'
import { LogoMark } from './Logo.jsx'
import { Link } from 'react-router'

export default function Header({ menuOpen, menuButton, onToggleMenu, apiStatus }) {
  return (
    <header className="app-header">
      <div className="header-content">
        <Button
          ref={menuButton}
          className="menu-button button-ghost"
          aria-expanded={menuOpen}
          aria-controls="application-sidebar"
          onClick={onToggleMenu}
        >
          <Icon name={menuOpen ? 'close' : 'menu'} size={20} />
          {menuOpen ? 'Close menu' : 'Menu'}
        </Button>
        <Link to="/" className="mobile-brand"><LogoMark size={26} /><span className="logo-word">Process<span>Lab</span></span></Link>
        <span className="header-label">Lab workspace</span>
        <span className="api-status" role="status" data-status={apiStatus}>{apiStatus}</span>
      </div>
    </header>
  )
}
