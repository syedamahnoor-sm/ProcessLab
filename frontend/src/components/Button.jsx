export default function Button({ children, href, className = '', ...props }) {
  const classes = `button ${className}`

  if (href) return <a className={classes} href={href} {...props}>{children}</a>

  return <button type="button" className={classes} {...props}>{children}</button>
}
