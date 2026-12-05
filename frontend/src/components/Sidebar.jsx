import { NavLink } from 'react-router'
import { practiceModules, simulatorModules } from '../modules.js'

export default function Sidebar({ open, onNavigate }) {
  return (
    <aside id="application-sidebar" className="sidebar" data-open={open}>
      <div className="brand">
        <img src="/processlab.svg" width="40" height="40" alt="" />
        <span>ProcessLab<small>Operating Systems Lab</small></span>
      </div>
      <nav aria-label="Main navigation">
        <NavLink className="current-link" to="/" end onClick={onNavigate}>
          <svg viewBox="0 0 20 20" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
            <rect x="3" y="3" width="6" height="6" rx="1" />
            <rect x="11" y="3" width="6" height="6" rx="1" />
            <rect x="3" y="11" width="6" height="6" rx="1" />
            <rect x="11" y="11" width="6" height="6" rx="1" />
          </svg>
          Dashboard preview
        </NavLink>
        {[
          { title: 'Simulators', items: simulatorModules },
          { title: 'Practice', items: practiceModules },
        ].map(({ title, items }) => (
          <div className="nav-group" key={title}>
            <h2>{title}</h2>
            <ul>
              {items.map((item) => (
                <li key={item}><span>{item}</span><small>Planned</small></li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  )
}
