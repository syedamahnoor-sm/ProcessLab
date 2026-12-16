import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import PageHeader from '../components/PageHeader.jsx'
import Card from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import { useAuth } from '../auth/useAuth.js'
import { listAttempts, getAttempt } from './api.js'
import ChallengeFeedback from './ChallengeFeedback.jsx'
import { formatAnswer } from './format.js'
import { labels } from './presentation.js'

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
  return <div className="challenge-page">
    <PageHeader title="My challenge attempts">Review answers and scores recorded for your account. Each valid submission creates one attempt; the best score for a challenge is its highest recorded score.</PageHeader>
    <Link className="text-link" to="/challenges">Browse Challenges</Link>
    <section className="challenge-filters" aria-label="Attempt history filters">
      <label>Simulator<select value={filters.module} onChange={event => update('module', event.target.value)}><option value="">All simulators</option>{Object.entries(labels).map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select></label>
      <label>Result<select value={filters.correct} onChange={event => update('correct', event.target.value)}><option value="">All results</option><option value="true">Correct</option><option value="false">Incorrect</option></select></label>
      <label>Challenge ID<input value={filters.challengeId} onChange={event => update('challengeId', event.target.value)} placeholder="Optional exact ID" maxLength={80} /></label>
    </section>
    {!current && <p role="status">Loading your attempts…</p>}
    {current?.error && <Card title="Attempt history unavailable"><p role="alert">{current.error}</p><Button onClick={() => setRetry(value => value + 1)}>Retry</Button></Card>}
    {current?.data && <>
      <p role="status">{current.data.pagination.total} recorded attempts</p>
      {!current.data.attempts.length ? <Card title="No attempts found"><p>Submit a challenge answer or change the filters to see your history.</p></Card> :
        <div className="challenge-history-list">{current.data.attempts.map(item => <Card key={item.id} title={item.title}>
          <p>{item.module ? labels[item.module] : 'Unavailable module'} · {item.algorithm ?? 'Unknown algorithm'} · {item.difficulty ?? 'Unknown difficulty'}</p>
          <p>{new Date(item.createdAt).toLocaleString()} · {item.isCorrect ? 'Correct' : 'Incorrect'} · {item.score}/{item.maxScore} points</p>
          <p>Submitted: {formatAnswer(item.submittedAnswer)}</p>
          <div className="challenge-answer-actions"><Button onClick={() => openFeedback(item.id)}>View Feedback</Button>
            {item.active && <Button to={`/challenges/${item.challengeId}`} className="button-secondary">Retry Challenge</Button>}</div>
        </Card>)}</div>}
      {current.data.pagination.totalPages > 1 && <nav className="challenge-pagination" aria-label="Attempt pages"><Button className="button-secondary" disabled={filters.page <= 1} onClick={() => setFilters(before => ({ ...before, page: before.page - 1 }))}>Previous</Button><span>Page {filters.page} of {current.data.pagination.totalPages}</span><Button className="button-secondary" disabled={filters.page >= current.data.pagination.totalPages} onClick={() => setFilters(before => ({ ...before, page: before.page + 1 }))}>Next</Button></nav>}
    </>}
    {feedbackError && <p role="alert">{feedbackError}</p>}
    {feedback && <ChallengeFeedback attempt={feedback} feedback={feedback.feedback} onClose={() => setFeedback(null)} />}
  </div>
}

export default function AttemptHistoryRoute() {
  const { user } = useAuth()
  return <AttemptHistory key={user?.id ?? 'guest'} />
}
