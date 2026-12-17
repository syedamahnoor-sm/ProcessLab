import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import PageHeader from '../components/PageHeader.jsx'
import Icon from '../components/Icon.jsx'
import Button from '../components/Button.jsx'
import { useAuth } from '../auth/useAuth.js'
import { listAttempts, getAttempt } from './api.js'
import ChallengeFeedback from './ChallengeFeedback.jsx'
import { formatAnswer } from './format.js'
import { labels } from './presentation.js'
import './challenges.css'

function AttemptHistory() {
  const [searchParams] = useSearchParams()
  const selectedAttempt = searchParams.get('attempt')
  const { user, expire } = useAuth()
  const userId = user?.id
  const [filters, setFilters] = useState({ module: '', correct: '', challengeId: '', page: 1, limit: 12 })
  const [load, setLoad] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [retry, setRetry] = useState(0)
  const [feedbackError, setFeedbackError] = useState('')
  useEffect(() => {
    if (!userId || !selectedAttempt) return
    const controller = new AbortController()
    getAttempt(selectedAttempt, controller.signal).then(item => {
      if (!controller.signal.aborted) setFeedback(item)
    }).catch(cause => {
      if (controller.signal.aborted) return
      if (cause.status === 401) expire(userId)
      setFeedbackError(cause.message)
    })
    return () => controller.abort()
  }, [selectedAttempt, userId, expire])
  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()
    listAttempts(filters, controller.signal).then(data => {
      if (!controller.signal.aborted) setLoad({ owner: userId, data })
    }).catch(cause => {
      if (controller.signal.aborted) return
      if (cause.status === 401) expire(userId)
      setLoad({ owner: userId, error: cause.message })
    })
    return () => controller.abort()
  }, [userId, filters, retry, expire])
  const current = load?.owner === user?.id ? load : null
  function update(key, value) {
    setFilters(before => ({ ...before, [key]: value, page: 1 }))
    setFeedback(null)
  }
  async function openFeedback(id) {
    try {
      const result = await getAttempt(id)
      setFeedback(result); setFeedbackError('')
      requestAnimationFrame(() => document.getElementById('challenge-feedback-status')?.focus())
    } catch (cause) {
      if (cause.status === 401 && user) expire(user.id)
      setFeedbackError(cause.message)
    }
  }
  const prev = () => setFilters(before => ({ ...before, page: before.page - 1 }))
  const next = () => setFilters(before => ({ ...before, page: before.page + 1 }))
  return <div className="challenge-page">
    <PageHeader title="My challenge attempts" eyebrow="Practice" icon={<Icon name="history" size={14} />}
      actions={<Button to="/challenges" className="button-secondary"><Icon name="target" size={16} />Browse Challenges</Button>}>
      Review answers and scores recorded for your account. Each valid submission creates one attempt; the best score for a challenge is its highest recorded score.
    </PageHeader>
    <section className="toolbar challenge-filters history-filters" aria-label="Attempt history filters">
      <label>Simulator<select value={filters.module} onChange={event => update('module', event.target.value)}><option value="">All simulators</option>{Object.entries(labels).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
      <label>Result<select value={filters.correct} onChange={event => update('correct', event.target.value)}><option value="">All results</option><option value="true">Correct</option><option value="false">Incorrect</option></select></label>
      <label>Challenge ID<input value={filters.challengeId} onChange={event => update('challengeId', event.target.value)} placeholder="Optional exact ID" maxLength={80} /></label>
    </section>
    {!current && <>
      <p role="status" className="loading-status">Loading your attempts…</p>
      <div className="skeleton-group" aria-hidden="true">{[1, 2, 3, 4].map(key => <span key={key} className="skeleton skeleton-row" />)}</div>
    </>}
    {current?.error && (
      <div className="notice" data-tone="error">
        <Icon name="alert" size={20} />
        <div className="notice-body">
          <strong>Attempt history unavailable</strong>
          <p role="alert">{current.error}</p>
          <div><Button className="button-secondary button-sm" onClick={() => setRetry(value => value + 1)}><Icon name="refresh" size={15} />Retry</Button></div>
        </div>
      </div>
    )}
    {feedbackError && <p role="alert" className="notice" data-tone="error"><Icon name="alert" size={18} />{feedbackError}</p>}
    {feedback && <ChallengeFeedback attempt={feedback} feedback={feedback.feedback} onClose={() => setFeedback(null)} />}
    {current?.data && <>
      <p role="status" className="challenge-count"><strong className="num">{current.data.pagination.total}</strong> recorded attempts</p>
      {!current.data.attempts.length ? (
        <div className="empty-state">
          <Icon name="history" size={28} />
          <h2>No attempts found</h2>
          <p>Submit a challenge answer or change the filters to see your history.</p>
          <Button to="/challenges" className="button-secondary button-sm">Browse Challenges</Button>
        </div>
      ) : (
        <ol className="history-list">{current.data.attempts.map(item => (
          <li key={item.id} data-correct={item.isCorrect}>
            <span className="activity-icon" aria-hidden="true"><Icon name={item.isCorrect ? 'check' : 'x'} size={15} /></span>
            <div className="history-main">
              <h2>{item.title}</h2>
              <p>{item.module ? labels[item.module] : 'Unavailable module'} · {item.algorithm ?? 'Unknown algorithm'} · {item.difficulty ?? 'Unknown difficulty'}</p>
              <p className="history-answer">Submitted: <span className="num">{formatAnswer(item.submittedAnswer)}</span></p>
            </div>
            <div className="history-result">
              <span className="badge" data-tone={item.isCorrect ? 'ok' : 'bad'}>{item.isCorrect ? 'Correct' : 'Incorrect'}</span>
              <strong className="num">{item.score}/{item.maxScore} <small>points</small></strong>
              <small className="num">{new Date(item.createdAt).toLocaleString()}</small>
            </div>
            <div className="history-actions">
              <Button className="button-secondary button-sm" onClick={() => openFeedback(item.id)}>View Feedback</Button>
              {item.active && <Button to={`/challenges/${item.challengeId}`} className="button-ghost button-sm">Retry Challenge</Button>}
            </div>
          </li>
        ))}</ol>
      )}
      {current.data.pagination.totalPages > 1 && <nav className="pagination challenge-pagination" aria-label="Attempt pages">
        <Button className="button-secondary button-sm" disabled={filters.page <= 1} onClick={prev}><Icon name="arrowLeft" size={15} />Previous</Button>
        <span>Page {filters.page} of {current.data.pagination.totalPages}</span>
        <Button className="button-secondary button-sm" disabled={filters.page >= current.data.pagination.totalPages} onClick={next}>Next<Icon name="arrowRight" size={15} /></Button>
      </nav>}
    </>}
  </div>
}

export default function AttemptHistoryRoute() {
  const { user } = useAuth()
  return <AttemptHistory key={user?.id ?? 'guest'} />
}
