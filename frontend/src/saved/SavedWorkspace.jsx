import { useLocation } from 'react-router'
import ProtectedRoute from '../auth/ProtectedRoute.jsx'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { validId } from './configuration.js'
import { useAuth } from '../auth/useAuth.js'
import { usePrivateData } from './usePrivateData.js'

function Loaded({ page: Page, id, module }) {
  const { data, error, retry } = usePrivateData({ id, module })
  if (error) return <div className="simulation-stack">
    <PageHeader title="Unable to open simulation">Return to your library to choose another configuration.</PageHeader>
    <div className="notice" data-tone="error">
      <Icon name="alert" size={20} />
      <div className="notice-body">
        <p role="alert">{validId(id) ? error : 'This saved simulation link has an invalid identifier.'}</p>
        <div>
          {validId(id) && <Button className="button-secondary button-sm" onClick={retry}><Icon name="refresh" size={15} />Retry</Button>}
          <Button to="/saved-simulations" className="button-sm">Back to library</Button>
        </div>
      </div>
    </div>
  </div>
  if (!data) return <p role="status" className="loading-status">Opening saved simulation...</p>
  return <Page saved={data.record} restored={data.initial} />
}

export default function SavedWorkspace({ page: Page }) {
  const { search, pathname } = useLocation()
  const { user } = useAuth()
  const ids = new URLSearchParams(search).getAll('saved')
  if (!ids.length) return <Page />
  const id = ids.length === 1 ? ids[0] : ''
  return <ProtectedRoute>
    <Loaded key={user?.id + pathname + id} page={Page} module={pathname.split('/').at(-1)} id={id} />
  </ProtectedRoute>
}
