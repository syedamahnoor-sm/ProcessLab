import { useEffect } from 'react'

export default function PageHeader({ title, children }) {
  useEffect(() => {
    document.title = `${title} | ProcessLab`
  }, [title])

  return (
    <div className="page-header">
      <h1>{title}</h1>
      <p>{children}</p>
    </div>
  )
}
