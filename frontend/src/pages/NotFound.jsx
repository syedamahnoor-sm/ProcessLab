import { useEffect } from 'react'
import { useLocation } from 'react-router'
import Button from '../components/Button.jsx'
import Logo from '../components/Logo.jsx'

// Styled as a page fault: the requested page is not in any frame.
export default function NotFound() {
  const { pathname } = useLocation()
  useEffect(() => {
    document.title = 'Page not found | ProcessLab'
  }, [])

  return (
    <main id="main-content" className="notfound" tabIndex={-1}>
      <div className="notfound-panel">
        <Logo size={28} />
        <p className="notfound-code">404 · Page fault</p>
        <h1>Page not found</h1>
        <p className="notfound-lede">
          The requested page is unavailable. It is not loaded in any frame, and no replacement can bring it in.
          Return to the workspace to find a module.
        </p>
        <div className="notfound-frames" aria-hidden="true">
          <span>/dashboard</span>
          <span>/challenges</span>
          <span>/simulators</span>
          <span>miss</span>
        </div>
        <p className="field-help mb-4">Requested: <code className="num">{pathname}</code></p>
        <div className="notfound-actions">
          <Button to="/dashboard" className="button-accent">Return to workspace</Button>
          <Button to="/" className="button-secondary">Go to home page</Button>
        </div>
      </div>
    </main>
  )
}
