import { Link, NavLink } from 'react-router'
import AccountLinks from '../auth/AccountLinks.jsx'
import { practiceModules, simulatorModules } from '../modules.js'

export default function Sidebar({ open, onNavigate }) {
  return (
    <aside id="application-sidebar" className="sidebar" data-open={open}>
      <Link className="brand" to="/" onClick={onNavigate}>
        <img src="/processlab.svg" width="40" height="40" alt="" />
        <span>ProcessLab<small>Operating Systems Lab</small></span>
      </Link>
      <nav aria-label="Main navigation">
        <NavLink className="workspace-link" to="/dashboard" end onClick={onNavigate}>
          <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <rect x="3" y="3" width="6" height="6" rx="1" />
            <rect x="11" y="3" width="6" height="6" rx="1" />
            <rect x="3" y="11" width="6" height="6" rx="1" />
            <rect x="11" y="11" width="6" height="6" rx="1" />
          </svg>
          Learning workspace
        </NavLink>
        {[
          { title: 'Simulators', items: simulatorModules },
          { title: 'Practice', items: practiceModules },
        ].map(({ title, items }) => (
          <div className="nav-group" key={title}>
            <h2>{title}</h2>
            <ul>
              {items.map((item) => (
                <li key={item.path}>
                  <NavLink className="workspace-link" to={item.path} end onClick={onNavigate}>{item.title}</NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <AccountLinks onNavigate={onNavigate} />
    </aside>
  )
}
