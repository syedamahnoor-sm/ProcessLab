import { useRef, useState } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'
import PageHeader from '../components/PageHeader.jsx'
import FormField from '../components/simulation/FormField.jsx'
import { useAuth } from '../auth/useAuth.js'
import { deleteSimulation, updateSimulation } from './api.js'
import { modules } from './configuration.js'
import { usePrivateData } from './usePrivateData.js'
import RecordDialog from './RecordDialog.jsx'

const icons = {
  'cpu-scheduling': 'M6 6h12v12H6z M9 2v4m6-4v4M9 18v4m6-4v4M2 9h4m-4 6h4m12-6h4m-4 6h4',
  'memory-allocation': 'M2 6h20v11H2z M7 9v5m5-5v5m5-5v5M6 17v3m6-3v3m6-3v3',
  'page-replacement': 'M8 3h12v14H8z M4 7v14h12M11 8h6m-6 4h5',
  'deadlock-avoidance': 'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3m-4 4v3',
  'disk-scheduling': 'M12 2a10 10 0 1 0 .01 0M12 10a2 2 0 1 0 .01 0M14 12l5-5',
}
const defaults = { search: '', module: '', algorithm: '', sort: 'updated', page: 1, limit: 12 }

function Filters({ query, change }) {
  const choices = query.module ? modules[query.module].algorithms :
    [...new Set(Object.values(modules).flatMap(item => item.algorithms))]
  return <div className="simulation-fields saved-filters">
    <FormField label="Search titles">
      <input type="search" maxLength={120} value={query.search} onChange={e => change({ search: e.target.value })} />
    </FormField>
    <FormField label="Simulator">
      <select value={query.module} onChange={e => change({ module: e.target.value, algorithm: '' })}>
        <option value="">All simulators</option>
        {Object.entries(modules).map(([key, item]) => <option key={key} value={key}>{item.title}</option>)}
      </select>
    </FormField>
    <FormField label="Algorithm">
      <select value={query.algorithm} onChange={e => change({ algorithm: e.target.value })}>
        <option value="">All algorithms</option>
        {choices.map(name => <option key={name}>{name}</option>)}
      </select>
    </FormField>
    <FormField label="Sort by">
      <select value={query.sort} onChange={e => change({ sort: e.target.value })}>
        <option value="updated">Recently updated</option>
        <option value="newest">Recently created</option>
        <option value="oldest">Oldest created</option>
        <option value="az">Title A-Z</option>
        <option value="za">Title Z-A</option>
      </select>
    </FormField>
  </div>
}

function Records({ recent }) {
  const [query, setQuery] = useState(defaults)
  const [dialog, setDialog] = useState(null)
  const [message, setMessage] = useState('')
  const status = useRef(null)
  const { data, error, retry } = usePrivateData(recent ? { limit: 3 } : query)
  const page = data?.pagination
  const filtered = query.search || query.module || query.algorithm

  function change(fields) {
    setQuery({ ...query, page: 1, ...fields })
    setMessage('')
  }

  async function submit(title) {
    const { action, item } = dialog
    if (action === 'Delete') {
      await deleteSimulation(item.id)
      if (data.simulations.length === 1 && query.page > 1) change({ page: query.page - 1 })
      setMessage('Simulation deleted.')
    } else {
      await updateSimulation(item.id, { title })
      setMessage('Simulation renamed.')
    }
    retry()
    requestAnimationFrame(() => status.current?.focus())
  }

  return <div className="simulation-stack">
    {!recent && <Filters query={query} change={change} />}
    <p role="status" ref={status} tabIndex={-1}>
      {message} {error ? '' : !data ? 'Loading saved simulations...' : !page.total
        ? filtered ? 'No matches. Try a different title or filter.' : 'No saved simulations yet. Save inputs from any simulator.'
        : !recent && page.total + (filtered ? ' matching ' : ' saved ') + (page.total === 1 ? 'simulation' : 'simulations')}
    </p>
    {error && <div role="alert">{error} <Button onClick={retry}>Retry</Button></div>}
    {data && <div className="module-grid">
      {data.simulations.map(item => (
        <Card key={item.id} title={item.title} className="saved-card">
          <p className="flex gap-2 items-center">
            <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.6" fill="none" aria-hidden="true">
              <path d={icons[item.module]} />
            </svg>
            {modules[item.module].title}
          </p>
          <p><strong>{item.algorithm}</strong> &middot; {item.summary}</p>
          <p className="field-help">Updated <time dateTime={item.updatedAt}>{new Date(item.updatedAt).toLocaleString()}</time></p>
          <div className="saved-actions">
            <Button aria-label={'Open ' + item.title} to={modules[item.module].path + '?saved=' + item.id}>Open</Button>
            {!recent && ['Rename', 'Delete'].map(action =>
              <Button key={action} className="button-secondary" aria-label={action + ' ' + item.title}
                onClick={() => setDialog({ action, item })}>{action}</Button>)}
          </div>
        </Card>
      ))}
    </div>}
    {!recent && page && page.totalPages > 1 && <nav className="saved-actions" aria-label="Simulation pages">
      <Button disabled={page.page === 1} onClick={() => change({ page: page.page - 1 })}>Previous</Button>
      Page {page.page} of {page.totalPages}
      <Button disabled={page.page >= page.totalPages} onClick={() => change({ page: page.page + 1 })}>Next</Button>
    </nav>}
    {dialog && <RecordDialog title={dialog.item.title} action={dialog.action} submit={submit} close={() => setDialog(null)} />}
  </div>
}

export default function Library({ recent = false }) {
  const { user, isLoading, authenticationStatus } = useAuth()
  if (recent) return <section className="mt-8">
    <h2 className="section-title">Recent saved simulations</h2>
    {user ? <>
      <Records key={user.id} recent />
      <Link className="text-link" to="/saved-simulations">View all saved simulations</Link>
    </> : <p>{isLoading ? 'Checking session...' : authenticationStatus === 'unavailable'
      ? 'Account services are temporarily unavailable.' : 'Sign in to save inputs and return to them here.'}</p>}
  </section>
  return <>
    <PageHeader title="Saved Simulations">Reopen your saved inputs, edit them and run the algorithm again. Only simulations you choose to save appear here.</PageHeader>
    <Records key={user.id} />
  </>
}
