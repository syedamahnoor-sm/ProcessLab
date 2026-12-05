import Button from '../components/Button.jsx'
import PageHeader from '../components/PageHeader.jsx'

export default function NotFound() {
  return (
    <main id="main-content" className="public-container public-main" tabIndex={-1}>
      <PageHeader title="Page not found">
        The requested page is unavailable. Return to the workspace to find a module.
      </PageHeader>
      <Button to="/dashboard">Return to workspace</Button>
    </main>
  )
}
