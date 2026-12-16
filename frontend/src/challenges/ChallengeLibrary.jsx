import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import PageHeader from '../components/PageHeader.jsx'
import Card from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import { simulatorModules } from '../modules.js'
import { listChallenges, listCatalogProgress } from './api.js'
import { useAuth } from '../auth/useAuth.js'
import { algorithmNames, icons, labels } from './presentation.js'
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
  return <div className="challenge-page">
    <PageHeader title="Challenge Mode">Practice operating system decisions using the same conventions as the simulators. Sign in to submit answers and keep your attempt history.</PageHeader>
    {user && <Link className="text-link" to="/challenges/history">View my attempt history</Link>}
    <section className="challenge-filters" aria-label="Challenge search and filters">
      <label>Search challenges<input value={filters.search} onChange={event => update('search', event.target.value)} maxLength={120} placeholder="Search by title" /></label>
      <label>Simulator<select value={filters.module} onChange={event => update('module', event.target.value)}><option value="">All simulators</option>{simulatorModules.map(item => <option key={item.path} value={item.path.split('/').at(-1)}>{item.title}</option>)}</select></label>
      <label>Algorithm<select value={filters.algorithm} onChange={event => update('algorithm', event.target.value)} disabled={!filters.module}><option value="">All algorithms</option>{selectedAlgorithms.map(item => <option key={item}>{item}</option>)}</select></label>
      <label>Difficulty<select value={filters.difficulty} onChange={event => update('difficulty', event.target.value)}><option value="">All levels</option><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>
      <label>Sort<select value={filters.sort} onChange={event => update('sort', event.target.value)}><option value="catalog">Course order</option><option value="title">Title A–Z</option><option value="points">Points: low to high</option></select></label>
    </section>
    {state === 'loading' && <p role="status" className="challenge-message">Loading challenge library…</p>}
    {state === 'error' && <Card title="Challenge library unavailable"><p role="alert">{error}</p><Button onClick={() => setRetry(value => value + 1)}>Retry</Button></Card>}
    {state === 'ready' && <>
      <p className="challenge-count" role="status">{data.pagination.total} {data.pagination.total === 1 ? 'challenge' : 'challenges'} available</p>
      <p className="challenge-coverage">Active catalog coverage: {data.coverage.map(item => `${labels[item.module]} (${item.count})`).join(' · ')}</p>
      {user && personal?.key === progressKey && personal.error && <p role="status">Personal completion is temporarily unavailable. {personal.error}</p>}
      {!data.challenges.length ? <Card title={filters.search || filters.module || filters.difficulty ? 'No matching challenges' : 'No challenges available'}><p>The catalog has no questions for these filters yet. Try changing a filter.</p></Card> :
        <div className="challenge-cards">{data.challenges.map(challenge => <Card key={challenge.id} title={challenge.title} className="challenge-card">
          <span className="challenge-module-icon" aria-hidden="true">{icons[challenge.module]}</span>
          <p>{labels[challenge.module]} · {challenge.algorithm}</p>
          <div className="challenge-badges"><span>{challenge.difficulty[0].toUpperCase() + challenge.difficulty.slice(1)}</span><span>{challenge.points} available points</span><span>{challenge.answerType === 'number' ? 'Number' : challenge.answerType === 'option' ? 'Multiple choice' : challenge.answerType === 'sequence' ? 'Ordered sequence' : 'Safe / unsafe'}</span></div>
          {user && personal?.key === progressKey && personal.progress?.[challenge.id] && <p className="challenge-personal-state">{personal.progress[challenge.id].solved ? 'Solved' : personal.progress[challenge.id].attemptCount ? 'Attempted' : 'Not attempted'} · Best {personal.progress[challenge.id].bestScore}/{challenge.points} points</p>}
          <Link className="text-link" to={'/challenges/' + encodeURIComponent(challenge.id)}>Open challenge</Link>
        </Card>)}</div>}
      {data.pagination.totalPages > 1 && <nav className="challenge-pagination" aria-label="Challenge pages">
        <Button className="button-secondary" disabled={filters.page <= 1} onClick={() => setFilters(current => ({ ...current, page: current.page - 1 }))}>Previous</Button>
        <span>Page {data.pagination.page} of {data.pagination.totalPages}</span>
        <Button className="button-secondary" disabled={filters.page >= data.pagination.totalPages} onClick={() => setFilters(current => ({ ...current, page: current.page + 1 }))}>Next</Button>
      </nav>}
    </>}
  </div>
}
