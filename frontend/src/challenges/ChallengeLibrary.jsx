import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import PageHeader from '../components/PageHeader.jsx'
import Icon from '../components/Icon.jsx'
import ModuleIcon from '../components/ModuleIcon.jsx'
import Button from '../components/Button.jsx'
import { simulatorModules } from '../modules.js'
import { listChallenges, listCatalogProgress } from './api.js'
import { useAuth } from '../auth/useAuth.js'
import { algorithmNames, labels } from './presentation.js'
import './challenges.css'

export default function ChallengeLibrary() {
  const [searchParams] = useSearchParams()
  const [filters, setFilters] = useState(() => ({ search: '',
    module: simulatorModules.some(item => item.path.endsWith('/' + searchParams.get('module'))) ? searchParams.get('module') : '',
    algorithm: '', difficulty: '', sort: 'catalog', page: 1, limit: 12 }))
  const [data, setData] = useState(null)
  const [state, setState] = useState('loading')
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const { user, expire } = useAuth()
  const userId = user?.id
  const [personal, setPersonal] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    const timer = setTimeout(() => {
      setState('loading')
      listChallenges(filters, controller.signal).then(result => {
        setData(result); setState('ready'); setError('')
      }).catch(cause => {
        if (!controller.signal.aborted) { setError(cause.message); setState('error') }
      })
    }, filters.search ? 250 : 0)
    return () => { clearTimeout(timer); controller.abort() }
  }, [filters, retry])

  const ids = state === 'ready' ? data.challenges.map(row => row.id) : []
  const idsKey = ids.join(',')
  const progressKey = userId + ':' + idsKey
  useEffect(() => {
    if (!userId || !idsKey) return
    const controller = new AbortController()
    listCatalogProgress(idsKey.split(','), controller.signal).then(progress => {
      if (!controller.signal.aborted) setPersonal({ key: progressKey, progress })
    }).catch(cause => {
      if (controller.signal.aborted) return
      if (cause.status === 401) expire(userId)
      setPersonal({ key: progressKey, error: cause.message })
    })
    return () => controller.abort()
  }, [progressKey, idsKey, userId, expire])

  function update(key, value) {
    setFilters(current => ({ ...current, [key]: value, page: 1,
      ...(key === 'module' ? { algorithm: '' } : {}) }))
  }

  const selectedAlgorithms = filters.module ? algorithmNames[filters.module] ?? [] : []
  const answerLabel = type => type === 'number' ? 'Number' : type === 'option' ? 'Multiple choice' : type === 'sequence' ? 'Ordered sequence' : 'Safe / unsafe'
  const status = id => user && personal?.key === progressKey && personal.progress?.[id]
  return <div className="challenge-page">
    <PageHeader title="Challenge Mode" eyebrow="Practice" icon={<Icon name="target" size={14} />}
      actions={user && <Button to="/challenges/history" className="button-secondary"><Icon name="history" size={16} />View my attempt history</Button>}>
      Practice operating system decisions using the same conventions as the simulators. Sign in to submit answers and keep your attempt history.
    </PageHeader>
    <section className="toolbar challenge-filters" aria-label="Challenge search and filters">
      <label>Search challenges<span className="search-input"><Icon name="search" size={16} /><input type="search" value={filters.search} onChange={event => update('search', event.target.value)} maxLength={120} placeholder="Search by title" /></span></label>
      <label>Simulator<select value={filters.module} onChange={event => update('module', event.target.value)}><option value="">All simulators</option>{simulatorModules.map(item => <option key={item.path} value={item.path.split('/').at(-1)}>{item.title}</option>)}</select></label>
      <label>Algorithm<select value={filters.algorithm} onChange={event => update('algorithm', event.target.value)} disabled={!filters.module}><option value="">All algorithms</option>{selectedAlgorithms.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>Difficulty<select value={filters.difficulty} onChange={event => update('difficulty', event.target.value)}><option value="">All levels</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>
      <label>Sort<select value={filters.sort} onChange={event => update('sort', event.target.value)}><option value="catalog">Course order</option><option value="title">Title A–Z</option><option value="points">Points: low to high</option></select></label>
    </section>
    {state === 'loading' && <>
      <p role="status" className="loading-status">Loading challenge library…</p>
      <div className="skeleton-group" aria-hidden="true">{[1, 2, 3, 4, 5].map(key => <span key={key} className="skeleton skeleton-row" />)}</div>
    </>}
    {state === 'error' && (
      <div className="notice" data-tone="error">
        <Icon name="alert" size={20} />
        <div className="notice-body">
          <strong>Challenge library unavailable</strong>
          <p role="alert">{error}</p>
          <div><Button className="button-secondary button-sm" onClick={() => setRetry(value => value + 1)}><Icon name="refresh" size={15} />Retry</Button></div>
        </div>
      </div>
    )}
    {state === 'ready' && <>
      <div className="challenge-summary">
        <p className="challenge-count" role="status"><strong className="num">{data.pagination.total}</strong> {data.pagination.total === 1 ? 'challenge' : 'challenges'} available</p>
        <p className="challenge-coverage"><span className="sr-only">Active catalog coverage: </span>{data.coverage.map(item => (
          <span key={item.module} className="coverage-item"><ModuleIcon module={item.module} size={14} />{labels[item.module]} <span className="num">({item.count})</span></span>
        ))}</p>
      </div>
      {user && personal?.key === progressKey && personal.error && <p role="status" className="notice" data-tone="warn"><Icon name="alert" size={18} />Personal completion is temporarily unavailable. {personal.error}</p>}
      {!data.challenges.length ? (
        <div className="empty-state">
          <Icon name="search" size={28} />
          <h2>{filters.search || filters.module || filters.difficulty ? 'No matching challenges' : 'No challenges available'}</h2>
          <p>The catalog has no questions for these filters yet. Try changing a filter.</p>
        </div>
      ) : (
        <ul className="challenge-list">{data.challenges.map(challenge => {
          const mine = status(challenge.id)
          const mineState = mine ? (mine.solved ? 'solved' : mine.attemptCount ? 'attempted' : 'new') : undefined
          return (
            <li key={challenge.id} className="challenge-row" data-state={mineState}>
              <ModuleIcon module={challenge.module} tile size={16} />
              <div className="challenge-row-main">
                <h2><Link to={'/challenges/' + encodeURIComponent(challenge.id)}>{challenge.title}</Link></h2>
                <p>{labels[challenge.module]} · {challenge.algorithm}</p>
              </div>
              <div className="challenge-row-meta">
                <span className="difficulty" data-level={challenge.difficulty}>
                  <span className="difficulty-bars" aria-hidden="true"><i /><i /><i /></span>
                  {challenge.difficulty[0].toUpperCase() + challenge.difficulty.slice(1)}
                </span>
                <span className="badge">{answerLabel(challenge.answerType)}</span>
                <span className="challenge-points num">{challenge.points} <small>available points</small></span>
              </div>
              {mine && <p className="challenge-personal-state" data-state={mineState}>
                {mine.solved ? 'Solved' : mine.attemptCount ? 'Attempted' : 'Not attempted'} · Best {mine.bestScore}/{challenge.points} points
              </p>}
              <span className="challenge-row-open" aria-hidden="true">Open challenge <Icon name="arrowRight" size={15} /></span>
            </li>
          )
        })}</ul>
      )}
      {data.pagination.totalPages > 1 && <nav className="pagination challenge-pagination" aria-label="Challenge pages">
        <Button className="button-secondary button-sm" disabled={filters.page <= 1} onClick={() => setFilters(current => ({ ...current, page: current.page - 1 }))}><Icon name="arrowLeft" size={15} />Previous</Button>
        <span>Page {data.pagination.page} of {data.pagination.totalPages}</span>
        <Button className="button-secondary button-sm" disabled={filters.page >= data.pagination.totalPages} onClick={() => setFilters(current => ({ ...current, page: current.page + 1 }))}>Next<Icon name="arrowRight" size={15} /></Button>
      </nav>}
    </>}
  </div>
}
