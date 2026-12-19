import { Link, useLocation } from 'react-router'
import AccountLinks from '../auth/AccountLinks.jsx'
import { useAuth } from '../auth/useAuth.js'
import { simulatorModules } from '../modules.js'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'
import ModuleIcon from './ModuleIcon.jsx'
import { moduleColors, moduleKey } from './moduleMeta.js'

const practice = [
  { path: '/challenges', title: 'Challenges', icon: 'flag' },
  { path: '/challenges/history', title: 'Attempt history', icon: 'history', private: true },
  { path: '/saved-simulations', title: 'Saved simulations', icon: 'bookmark', private: true },
]

// Challenge questions belong to Challenges; attempt history has its own entry.
function isActive(path, pathname) {
  if (path === '/challenges') return pathname === path || (pathname.startsWith('/challenges/') && pathname !== '/challenges/history')
  return pathname === path
}

function NavItem({ to, active, onNavigate, children, style }) {
  return (
    <li>
      <Link className="nav-link" to={to} onClick={onNavigate} aria-current={active ? 'page' : undefined} style={style}>
        {children}
      </Link>
    </li>
  )
}

export default function Sidebar({ open, onNavigate }) {
  const { pathname } = useLocation()
  const { user } = useAuth()
  return (
    <aside id="application-sidebar" className="sidebar" data-open={open}>
      <div className="sidebar-brand">
        <Logo onClick={onNavigate} subtitle="Operating systems lab" />
      </div>
      <nav aria-label="Main navigation" className="sidebar-nav">
        <ul>
          <NavItem to="/dashboard" active={pathname === '/dashboard'} onNavigate={onNavigate}>
            <Icon name="dashboard" />Dashboard
          </NavItem>
        </ul>
        <div className="nav-group">
          <h2>Simulators</h2>
          <ul>
            {simulatorModules.map(({ path, title, algorithms }) => (
              <NavItem key={path} to={path} active={pathname === path} onNavigate={onNavigate}
                style={{ '--module': moduleColors[moduleKey(path)] }}>
                <span className="nav-module-icon"><ModuleIcon module={moduleKey(path)} /></span>
                <span className="nav-label">{title}</span>
                <span className="nav-count" aria-label={algorithms.length + ' algorithms'}>{algorithms.length}</span>
              </NavItem>
            ))}
          </ul>
        </div>
        <div className="nav-group">
          <h2>Practice</h2>
          <ul>
            {practice.map(item => (
              <NavItem key={item.path} to={item.path} active={isActive(item.path, pathname)} onNavigate={onNavigate}>
                <Icon name={item.icon} />
                <span className="nav-label">{item.title}</span>
                {item.private && !user && <span className="nav-lock"><Icon name="lock" size={14} /><span className="sr-only">(sign-in required)</span></span>}
              </NavItem>
            ))}
          </ul>
        </div>
      </nav>
      <div className="sidebar-account">
        <AccountLinks onNavigate={onNavigate} variant="shell" />
      </div>
    </aside>
  )
}
