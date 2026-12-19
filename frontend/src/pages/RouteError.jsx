import { useEffect } from 'react'
import { useRouteError } from 'react-router'
import Button from '../components/Button.jsx'
import Logo from '../components/Logo.jsx'
import { isPageLoadError } from './routeError.js'

// Shown by the router when a page fails to render. The usual cause is a page file that could not
// download, for example after a new release replaced the files an open tab expected. Reloading fixes it.
export default function RouteError() {
  const error = useRouteError()
  const loadFailed = isPageLoadError(error)

  useEffect(() => {
    document.title = 'Page unavailable | ProcessLab'
    console.error(error)
  }, [error])

  return (
    <main id="main-content" className="notfound" tabIndex={-1}>
      <div className="notfound-panel">
        <Logo size={28} />
        <p className="notfound-code">{loadFailed ? 'Load error' : 'Application error'}</p>
        <h1>This page could not be displayed</h1>
        <p className="notfound-lede" role="alert">
          {loadFailed
            ? 'Part of ProcessLab could not be downloaded. Check your connection, then reload the page. A recent update can also cause this.'
            : 'Something went wrong while showing this page. Reload the page or return to the workspace.'}
        </p>
        <div className="notfound-actions">
          <Button className="button-accent" onClick={() => window.location.reload()}>Reload page</Button>
          <Button to="/dashboard" className="button-secondary">Return to workspace</Button>
        </div>
      </div>
    </main>
  )
}
