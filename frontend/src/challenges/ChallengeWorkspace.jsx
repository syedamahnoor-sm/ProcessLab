import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import PageHeader from '../components/PageHeader.jsx'
import Card from '../components/Card.jsx'
import Button from '../components/Button.jsx'
import { getChallenge } from './api.js'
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
  if (challenge.answerType === 'number') return <label className="challenge-answer-field">Your numerical answer<input type="text" inputMode="decimal" value={value} onChange={event => onChange(event.target.value)} aria-describedby={errorId} aria-invalid={invalid} /><small id={errorId}>Use standard decimal notation. {challenge.numericPrecision === 0 ? 'Enter a whole number.' : challenge.numericPrecision != null ? `Round to no more than ${challenge.numericPrecision} decimal places.` : 'Enter a number.'}</small></label>
  if (challenge.answerType === 'option') return <fieldset className="challenge-answer-field"><legend>Choose one answer</legend>{challenge.options.map(option => <label className="challenge-option" key={option.id}><input type="radio" name="challenge-option" value={option.id} checked={value === option.id} onChange={() => onChange(option.id)} />{option.label}</label>)}</fieldset>
  if (challenge.answerType === 'safety') return <fieldset className="challenge-answer-field"><legend>Classify this configuration</legend>{[['safe', 'Safe — all processes can hypothetically complete'], ['unsafe', 'Unsafe — no complete safe sequence is guaranteed']].map(([id, label]) => <label className="challenge-option" key={id}><input type="radio" name="challenge-safety" checked={value === id} onChange={() => onChange(id)} />{label}</label>)}</fieldset>
  const selected = Array.isArray(value) ? value : []
  const choices = challengeSequenceChoices(challenge)
  function move(index, delta) { const next = [...selected]; const target = index + delta; if (target < 0 || target >= next.length) return; [next[index], next[target]] = [next[target], next[index]]; onChange(next) }
  return <div className="challenge-answer-field"><label htmlFor="sequence-choice">Add an identifier</label><div className="challenge-sequence-add"><select id="sequence-choice" value="" onChange={event => { if (event.target.value) onChange([...selected, event.target.value]) }}><option value="">Choose identifier</option>{choices.map((choice, i) => <option key={choice + '-' + i} value={choice} disabled={!challenge.allowRepeated && selected.includes(choice)}>{choice}</option>)}</select><Button className="button-secondary" onClick={() => onChange([])}>Clear sequence</Button></div><ol className="challenge-sequence-list">{selected.map((item, i) => <li key={i}><span>{i + 1}. {item}</span><div><Button className="button-secondary" aria-label={`Move ${item} at position ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</Button><Button className="button-secondary" aria-label={`Move ${item} at position ${i + 1} down`} disabled={i === selected.length - 1} onClick={() => move(i, 1)}>↓</Button><Button className="button-secondary" aria-label={`Remove ${item} from position ${i + 1}`} onClick={() => onChange(selected.filter((_, j) => j !== i))}>Remove</Button></div></li>)}</ol><small id={errorId}>Build the ordered identifiers requested. Use the up and down buttons to reorder.</small></div>
}

function ChallengeWorkspace({ id }) {
  const [load, setLoad] = useState(null)
  const [answer, setAnswer] = useState('')
  const [message, setMessage] = useState('')
  const [answerError, setAnswerError] = useState('')
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    getChallenge(id, controller.signal).then(challenge => setLoad({ status: 'ready', challenge }))
      .catch(cause => { if (!controller.signal.aborted) setLoad({ status: 'error', error: cause.message }) })
    return () => controller.abort()
  }, [id, retry])
  const challenge = load?.status === 'ready' ? load.challenge : null
  const state = load?.status ?? 'loading'
  const validation = useMemo(() => validateChallengeAnswer(challenge, answer), [challenge, answer])
  function checkAnswer(event) {
    event.preventDefault()
    if (!validation.valid) { setAnswerError(validation.error); setMessage(''); return }
    setAnswerError('')
    setMessage('Your answer is structurally valid. Evaluation and attempt saving are not enabled yet; your answer has not been graded or stored.')
  }
  return <div className="challenge-page">
    <Link className="text-link" to="/challenges">← Back to Challenges</Link>
    {state === 'loading' && <p role="status" className="challenge-message">Loading challenge…</p>}
    {state === 'error' && <Card title="Challenge unavailable"><p role="alert">{load.error}</p><div className="challenge-answer-actions"><Button className="button-secondary" onClick={() => { setLoad(null); setRetry(value => value + 1) }}>Retry</Button><Button to="/challenges" className="button-secondary">Return to challenge library</Button></div></Card>}
    {challenge && <>
      <PageHeader title={challenge.title}>{labels[challenge.module]} · {challenge.algorithm} · {challenge.difficulty} · {challenge.points} available points</PageHeader>
      <Card title="Problem" className="challenge-workspace-card"><p className="challenge-question">{challenge.question}</p></Card>
      <Card title="Given information" className="challenge-workspace-card"><Configuration challenge={challenge} /></Card>
      <Card title="Your answer" className="challenge-workspace-card"><form onSubmit={checkAnswer} noValidate>
        <AnswerInput challenge={challenge} value={answer} invalid={Boolean(answerError)} onChange={value => { setAnswer(value); setAnswerError(''); setMessage('') }} />
        {answerError && <p className="field-error" role="alert">{answerError}</p>}
        <div className="challenge-answer-actions"><Button type="submit">Check answer format</Button><Button className="button-secondary" onClick={() => { setAnswer(challenge.answerType === 'sequence' ? [] : ''); setAnswerError(''); setMessage('') }}>Clear answer</Button></div>
        {message && <p role="status" className="challenge-evaluation-notice">{message}</p>}
        <p className="challenge-phase-note">Answer evaluation, correctness feedback, scoring and attempt history are planned for a later phase. No answer is submitted or saved here.</p>
      </form></Card>
    </>}
  </div>
}

export default function ChallengeRoute() {
  const { id } = useParams()
  return <ChallengeWorkspace key={id} id={id} />
}
