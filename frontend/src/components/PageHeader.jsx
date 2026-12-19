import { useEffect } from 'react'
import { Link } from 'react-router'
import Icon from './Icon.jsx'

// crumbs: [{ to, label }] rendered before the title. actions: controls aligned to the right.
export default function PageHeader({ title, children, eyebrow, icon, actions, crumbs, className = '' }) {
  useEffect(() => {
    document.title = `${title} | ProcessLab`
  }, [title])

  return (
    <div className={'page-header ' + className}>
      {crumbs && (
        <nav aria-label="Breadcrumb" className="crumbs">
          <ol>
            {crumbs.map(item => (
              <li key={item.label}>
                {item.to ? <Link to={item.to}>{item.label}</Link> : <span>{item.label}</span>}
                <Icon name="chevronRight" size={12} />
              </li>
            ))}
            <li aria-current="page">{title}</li>
          </ol>
        </nav>
      )}
      <div className="page-header-main">
        <div className="page-header-text">
          {(eyebrow || icon) && <p className="page-eyebrow">{icon}{eyebrow}</p>}
          <h1>{title}</h1>
          {children && <p className="page-lede">{children}</p>}
        </div>
        {actions && <div className="page-header-actions">{actions}</div>}
      </div>
    </div>
  )
}
