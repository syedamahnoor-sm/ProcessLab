import { useRef, useState } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import ModuleIcon from '../components/ModuleIcon.jsx'
import PageHeader from '../components/PageHeader.jsx'
import FormField from '../components/simulation/FormField.jsx'
import { useAuth } from '../auth/useAuth.js'
import { deleteSimulation, updateSimulation } from './api.js'
import { modules } from './configuration.js'
import { usePrivateData } from './usePrivateData.js'
import RecordDialog from './RecordDialog.jsx'

const defaults = { search: '', module: '', algorithm: '', sort: 'updated', page: 1, limit: 12 }

function Filters({ query, change }) {
  const choices = query.module ? modules[query.module].algorithms :
    [...new Set(Object.values(modules).flatMap(item => item.algorithms))]
  return <div className="toolbar saved-filters">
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

  const statusText = error ? '' : !data ? 'Loading saved simulations...' : !page.total
    ? filtered ? 'No matches. Try a different title or filter.' : 'No saved simulations yet. Save inputs from any simulator.'
    : !recent && page.total + (filtered ? ' matching ' : ' saved ') + (page.total === 1 ? 'simulation' : 'simulations')
  return <div className="simulation-stack saved-library">
    {!recent && <Filters query={query} change={change} />}
    <p role="status" ref={status} tabIndex={-1} className={!data && !error ? 'loading-status' : 'saved-status'}>
      {message && <span className="badge" data-tone="ok">{message}</span>} {statusText}
    </p>
    {!data && !error && <div className="skeleton-group saved-skeleton" aria-hidden="true">{[1, 2, 3].map(key => <span key={key} className="skeleton skeleton-block" />)}</div>}
    {error && <div role="alert" className="notice" data-tone="error"><Icon name="alert" size={20} /><div className="notice-body"><p>{error}</p><div><Button className="button-secondary button-sm" onClick={retry}><Icon name="refresh" size={15} />Retry</Button></div></div></div>}
    {data && !page.total && !recent && (
      <div className="empty-state">
        <Icon name={filtered ? 'search' : 'bookmark'} size={28} />
        <h2>{filtered ? 'No matching simulations' : 'Your library is empty'}</h2>
        <p>{filtered ? 'Change the search or filters to see more.' : 'Run any simulator, then choose Save simulation to keep its inputs here.'}</p>
        {!filtered && <Button to="/dashboard" className="button-secondary button-sm">Open a simulator</Button>}
      </div>
    )}
    {data && page.total > 0 && <ul className="saved-grid">
      {data.simulations.map(item => (
        <li key={item.id} className="saved-card" data-module={item.module}>
          <div className="saved-card-head">
            <ModuleIcon module={item.module} tile size={16} />
            <span className="saved-module">{modules[item.module].title}</span>
          </div>
          <h2>{item.title}</h2>
          <p className="saved-summary"><span className="badge">{item.algorithm}</span> <span>{item.summary}</span></p>
          <p className="field-help">Updated <time dateTime={item.updatedAt}>{new Date(item.updatedAt).toLocaleString()}</time></p>
          <div className="saved-actions">
            <Button className="button-sm" aria-label={'Open ' + item.title} to={modules[item.module].path + '?saved=' + item.id}>Open<Icon name="arrowRight" size={15} /></Button>
            {!recent && <span className="saved-actions-secondary">
              <Button className="button-ghost icon-button button-sm" aria-label={'Rename ' + item.title} title="Rename"
                onClick={() => setDialog({ action: 'Rename', item })}><Icon name="pencil" size={16} /></Button>
              <Button className="button-ghost icon-button button-sm saved-delete" aria-label={'Delete ' + item.title} title="Delete"
                onClick={() => setDialog({ action: 'Delete', item })}><Icon name="trash" size={16} /></Button>
            </span>}
          </div>
        </li>
      ))}
    </ul>}
    {!recent && page && page.totalPages > 1 && <nav className="pagination" aria-label="Simulation pages">
      <Button className="button-secondary button-sm" disabled={page.page === 1} onClick={() => change({ page: page.page - 1 })}><Icon name="arrowLeft" size={15} />Previous</Button>
      <span>Page {page.page} of {page.totalPages}</span>
      <Button className="button-secondary button-sm" disabled={page.page >= page.totalPages} onClick={() => change({ page: page.page + 1 })}>Next<Icon name="arrowRight" size={15} /></Button>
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
    <PageHeader title="Saved Simulations" eyebrow="Library" icon={<Icon name="bookmark" size={14} />}>
      Reopen your saved inputs, edit them and run the algorithm again. Only simulations you choose to save appear here.
    </PageHeader>
    <Records key={user.id} />
  </>
}
