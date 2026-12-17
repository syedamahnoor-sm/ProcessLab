import { Link } from 'react-router'

// The mark is a tiny Gantt chart: three process bars and a dashed time cursor.
export function LogoMark({ size = 32 }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 32 32" fill="none" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#16191f" />
      <rect x="6" y="8" width="11" height="4" rx="1" fill="#f4f2ed" />
      <rect x="12" y="14" width="14" height="4" rx="1" fill="#e2541b" />
      <rect x="8" y="20" width="8" height="4" rx="1" fill="#f4f2ed" fillOpacity=".55" />
      <path d="M20 6v20" stroke="#f4f2ed" strokeWidth="1.5" strokeDasharray="2 2" />
    </svg>
  )
}

export default function Logo({ to = '/', onClick, size = 32, subtitle }) {
  return (
    <Link className="logo" to={to} onClick={onClick}>
      <LogoMark size={size} />
      <span className="logo-text">
        <span className="logo-word">Process<span>Lab</span></span>
        {subtitle && <small>{subtitle}</small>}
      </span>
    </Link>
  )
}
