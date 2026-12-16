import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import PageHeader from '../components/PageHeader.jsx'
import Card from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import { getChallenge, getAttempt, listChallengeAttempts, newSubmissionId, submitAttempt } from './api.js'
import { useAuth } from '../auth/useAuth.js'
import ChallengeFeedback from './ChallengeFeedback.jsx'
import { formatAnswer } from './format.js'
import { challengeSequenceChoices, validateChallengeAnswer } from './validation.js'
import { labels } from './presentation.js'

function Table({ heads, rows, caption }) {
  return <div className="table-scroll" role="region" aria-label={caption} tabIndex={0}><table><caption>{caption}</caption><thead><tr>{heads.map(head => <th scope="col" key={head}>{head}</th>)}</tr></thead><tbody>{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j}>{cell}</td>)}</tr>)}</tbody></table></div>
}

function Configuration({ challenge }) {
  const config = challenge.configuration
  switch (challenge.module) {
    case 'cpu-scheduling': return <>
      <Table caption="Process inputs" heads={['Process', 'Arrival', 'Burst', ...(config.processes.some(row => 'priority' in row) ? ['Priority'] : [])]} rows={config.processes.map(row => [row.id, row.arrivalTime, row.burstTime, ...('priority' in row ? [row.priority] : [])])} />
      {config.quantum != null && <p>Round Robin quantum: <strong>{config.quantum}</strong></p>}
    </>
    case 'memory-allocation': return <><Table caption="Memory blocks" heads={['Block', 'Capacity (KB)']} rows={config.blocks.map(row => [row.id, row.size])} /><Table caption="Process requirements" heads={['Process', 'Required (KB)']} rows={config.processes.map(row => [row.id, row.size])} /><p>Each process uses one variable-sized contiguous block. Remaining capacity can be reused.</p></>
    case 'page-replacement': return <><p>References in order: <strong>{config.references.join(' → ')}</strong></p><p>Frames: <strong>{config.frameCount}</strong>. Page 0 is a valid page identifier.</p></>
    case 'deadlock-avoidance': return <><Table caption="Allocation and maximum claims" heads={['Process', ...Array.from({ length: config.resourceCount }, (_, i) => `Allocation ${String.fromCharCode(65 + i)}`), ...Array.from({ length: config.resourceCount }, (_, i) => `Maximum ${String.fromCharCode(65 + i)}`)]} rows={config.allocation.map((row, i) => [`P${i}`, ...row, ...config.maximum[i]])} /><p>Available resources: <strong>[{config.available.join(', ')}]</strong></p></>
    case 'disk-scheduling': return <><p>Requests in original order: <strong>{config.queue.map((value, i) => `R${i + 1}: ${value}`).join(' · ')}</strong></p><p>Initial head: <strong>{config.head}</strong>; cylinders: <strong>0–{config.maximum}</strong>{['SCAN', 'C-SCAN', 'LOOK'].includes(challenge.algorithm) ? <>; initial direction: <strong>{config.direction === 'right' ? 'Right / higher' : 'Left / lower'}</strong></> : null}</p><p>Movement is measured in cylinders; this model does not estimate hardware time.</p></>
    default: return null
  }
}

function AnswerInput({ challenge, value, onChange, invalid }) {
  const errorId = 'answer-guidance'
  if (challenge.answerType === 'number') return <label className="challenge-answer-field">Your numerical answer<input id="challenge-answer-input" type="text" inputMode="decimal" value={value} onChange={event => onChange(event.target.value)} aria-describedby={`${errorId}${invalid ? ' challenge-answer-error' : ''}`} aria-invalid={invalid} /><small id={errorId}>Use standard decimal notation. {challenge.numericPrecision === 0 ? 'Enter a whole number.' : challenge.numericPrecision != null ? `Round to no more than ${challenge.numericPrecision} decimal places.` : 'Enter a number.'}</small></label>
  if (challenge.answerType === 'option') return <fieldset className="challenge-answer-field"><legend>Choose one answer</legend>{challenge.options.map(option => <label className="challenge-option" key={option.id}><input type="radio" name="challenge-option" value={option.id} checked={value === option.id} onChange={() => onChange(option.id)} />{option.label}</label>)}</fieldset>
  if (challenge.answerType === 'safety') return <fieldset className="challenge-answer-field"><legend>Classify this configuration</legend>{[['safe', 'Safe — all processes can hypothetically complete'], ['unsafe', 'Unsafe — no complete safe sequence is guaranteed']].map(([id, label]) => <label className="challenge-option" key={id}><input type="radio" name="challenge-safety" checked={value === id} onChange={() => onChange(id)} />{label}</label>)}</fieldset>
  const selected = Array.isArray(value) ? value : []
  const choices = challengeSequenceChoices(challenge)
  function move(index, delta) { const next = [...selected]; const target = index + delta; if (target < 0 || target >= next.length) return; [next[index], next[target]] = [next[target], next[index]]; onChange(next) }
  return <div className="challenge-answer-field"><label htmlFor="sequence-choice">Add an identifier</label><div className="challenge-sequence-add"><select id="sequence-choice" value="" onChange={event => { if (event.target.value) onChange([...selected, event.target.value]) }}><option value="">Choose identifier</option>{choices.map((choice, i) => <option key={choice + '-' + i} value={choice} disabled={!challenge.allowRepeated && selected.includes(choice)}>{choice}</option>)}</select><Button className="button-secondary" onClick={() => onChange([])}>Clear sequence</Button></div><ol className="challenge-sequence-list">{selected.map((item, i) => <li key={i}><span>{i + 1}. {item}</span><div><Button className="button-secondary" aria-label={`Move ${item} at position ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</Button><Button className="button-secondary" aria-label={`Move ${item} at position ${i + 1} down`} disabled={i === selected.length - 1} onClick={() => move(i, 1)}>↓</Button><Button className="button-secondary" aria-label={`Remove ${item} from position ${i + 1}`} onClick={() => onChange(selected.filter((_, j) => j !== i))}>Remove</Button></div></li>)}</ol><small id={errorId}>Build the ordered identifiers requested. Use the up and down buttons to reorder.</small></div>
}

function ChallengeWorkspace({ id }) {
  const { user, isLoading, expire } = useAuth()
  const userId = user?.id
  const [load, setLoad] = useState(null)
  const [answer, setAnswer] = useState('')
  const [message, setMessage] = useState('')
  const [answerError, setAnswerError] = useState('')
  const [retry, setRetry] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [feedback, setFeedback] = useState(null)
  const [recent, setRecent] = useState(null)
  const [guestPrompt, setGuestPrompt] = useState(false)
  const submission = useRef(null)
  const inFlight = useRef(false)
  useEffect(() => {
    const controller = new AbortController()
    getChallenge(id, controller.signal).then(challenge => setLoad({ status: 'ready', challenge }))
      .catch(cause => { if (!controller.signal.aborted) setLoad({ status: 'error', error: cause.message }) })
    return () => controller.abort()
  }, [id, retry])
  useEffect(() => {
    if (!userId) return
    const controller = new AbortController()
    listChallengeAttempts(id, { limit: 5 }, controller.signal).then(data => {
      if (!controller.signal.aborted) setRecent({ owner: userId, data })
    }).catch(cause => {
      if (controller.signal.aborted) return
      if (cause.status === 401) expire(userId)
      setRecent({ owner: userId, error: cause.message })
    })
    return () => controller.abort()
  }, [id, userId, expire, retry])
  const challenge = load?.status === 'ready' ? load.challenge : null
  const state = load?.status ?? 'loading'
  const validation = useMemo(() => validateChallengeAnswer(challenge, answer), [challenge, answer])
  const personal = recent?.owner === user?.id ? recent : null
  async function checkAnswer(event) {
    event.preventDefault()
    if (inFlight.current) return
    if (!validation.valid) { setAnswerError(validation.error); setMessage(''); return }
    setAnswerError('')
    if (!user) { setGuestPrompt(true); return }
    const serialized = JSON.stringify(validation.answer)
    if (!submission.current || submission.current.answer !== serialized) submission.current = { id: newSubmissionId(), answer: serialized }
    inFlight.current = true
    setSubmitting(true)
    setMessage('')
    try {
      const result = await submitAttempt(id, validation.answer, submission.current.id)
      setFeedback({ attempt: result.attempt, feedback: result.feedback })
      setRecent(current => current?.owner === user.id ? { owner: user.id, data: {
        ...current.data, progress: result.progress,
        attempts: [result.attempt, ...(current.data?.attempts ?? []).filter(item => item.id !== result.attempt.id)].slice(0, 5),
      } } : { owner: user.id, data: { attempts: [result.attempt], progress: result.progress } })
      requestAnimationFrame(() => document.getElementById('challenge-feedback-status')?.focus())
    } catch (cause) {
      if (cause.status === 401) expire(user.id)
      if (cause.status === 409) submission.current = null
      setMessage(cause.message + (cause.status === 0 || cause.status === 503 ? ' Retry to confirm this same submission.' : ''))
    } finally { inFlight.current = false; setSubmitting(false) }
  }
  function tryAgain() {
    setFeedback(null); setAnswer(challenge.answerType === 'sequence' ? [] : ''); setMessage('')
    setAnswerError(''); setGuestPrompt(false); submission.current = null
    requestAnimationFrame(() => document.getElementById('challenge-answer-input')?.focus())
  }
  async function viewFeedback(attemptId) {
    try {
      const item = await getAttempt(attemptId)
      setFeedback({ attempt: item, feedback: item.feedback })
      setMessage('')
      requestAnimationFrame(() => document.getElementById('challenge-feedback-status')?.focus())
    } catch (cause) {
      if (cause.status === 401 && user) expire(user.id)
      setMessage(cause.message)
    }
  }
  return <div className="challenge-page">
    <Link className="text-link" to="/challenges">← Back to Challenges</Link>
    {state === 'loading' && <p role="status" className="challenge-message">Loading challenge…</p>}
    {state === 'error' && <Card title="Challenge unavailable"><p role="alert">{load.error}</p><div className="challenge-answer-actions"><Button className="button-secondary" onClick={() => { setLoad(null); setRetry(value => value + 1) }}>Retry</Button><Button to="/challenges" className="button-secondary">Return to challenge library</Button></div></Card>}
    {challenge && <>
      <PageHeader title={challenge.title}>{labels[challenge.module]} · {challenge.algorithm} · {challenge.difficulty} · {challenge.points} available points</PageHeader>
      <Card title="Problem" className="challenge-workspace-card"><p className="challenge-question">{challenge.question}</p></Card>
      <Card title="Given information" className="challenge-workspace-card"><Configuration challenge={challenge} /></Card>
      {user && personal?.data?.progress && <Card title="Your progress"><p>{personal.data.progress.solved ? 'Solved' : personal.data.progress.attemptCount ? 'Attempted' : 'Not attempted'} · {personal.data.progress.attemptCount} attempts · {personal.data.progress.correctCount} correct · best {personal.data.progress.bestScore}/{challenge.points} points</p></Card>}
      {user && personal?.error && <p role="status">Personal attempts are temporarily unavailable. {personal.error}</p>}
      {!feedback && <Card title="Your answer" className="challenge-workspace-card"><form onSubmit={checkAnswer} noValidate>
        <AnswerInput challenge={challenge} value={answer} invalid={Boolean(answerError)} onChange={value => { setAnswer(value); setAnswerError(''); setMessage(''); submission.current = null }} />
        {answerError && <p className="field-error" role="alert" id="challenge-answer-error">{answerError}</p>}
        <div className="challenge-answer-actions"><Button type="submit" disabled={submitting || isLoading}>{submitting ? 'Submitting…' : 'Submit Answer'}</Button><Button className="button-secondary" disabled={submitting} onClick={() => { setAnswer(challenge.answerType === 'sequence' ? [] : ''); setAnswerError(''); setMessage(''); submission.current = null }}>Clear answer</Button></div>
        {submitting && <p role="status">Saving and evaluating your answer…</p>}
        {guestPrompt && <div className="challenge-phase-note" role="status"><p>Sign in to submit and save your attempt. Your draft stays here until you leave this page; navigating to sign in may discard it.</p><div className="challenge-answer-actions"><Button to="/login" state={{ from: `/challenges/${id}` }}>Sign In</Button><Button to="/register" state={{ from: `/challenges/${id}` }} className="button-secondary">Create Account</Button><Button className="button-secondary" onClick={() => setGuestPrompt(false)}>Dismiss</Button></div></div>}
      </form></Card>}
      {feedback && <ChallengeFeedback attempt={feedback.attempt} feedback={feedback.feedback} onRetry={tryAgain} onClose={() => setFeedback(null)} />}
      {message && <p role="alert" className="challenge-evaluation-notice">{message}</p>}
      {user && personal?.data?.attempts?.length > 0 && <Card title="Recent attempts"><div className="table-scroll" role="region" tabIndex={0} aria-label="Recent challenge attempts"><table><caption>Recent challenge attempts</caption><thead><tr><th scope="col">When</th><th scope="col">Answer</th><th scope="col">Result</th><th scope="col">Score</th><th scope="col">Feedback</th></tr></thead><tbody>{personal.data.attempts.map(item => <tr key={item.id}><td>{new Date(item.createdAt).toLocaleString()}</td><td>{formatAnswer(item.submittedAnswer)}</td><td>{item.isCorrect ? 'Correct' : 'Incorrect'}</td><td>{item.score}/{item.maxScore}</td><td><Button className="button-secondary" onClick={() => viewFeedback(item.id)}>View Feedback</Button></td></tr>)}</tbody></table></div><Link className="text-link" to="/challenges/history">Complete attempt history</Link></Card>}
    </>}
  </div>
}

export default function ChallengeRoute() {
  const { id } = useParams()
  const { user } = useAuth()
  return <ChallengeWorkspace key={`${id}:${user?.id ?? 'guest'}`} id={id} />
}
