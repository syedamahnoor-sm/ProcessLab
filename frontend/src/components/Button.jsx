import { Link } from 'react-router'

export default function Button({ children, to, href, className = '', ...props }) {
  const classes = `button ${className}`

  if (to) return <Link className={classes} to={to} {...props}>{children}</Link>
  if (href) return <a className={classes} href={href} {...props}>{children}</a>

  return <button type="button" className={classes} {...props}>{children}</button>
}
