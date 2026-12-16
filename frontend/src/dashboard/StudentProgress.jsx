import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'
import { simulatorModules } from '../modules.js'
import { useAuth } from '../auth/useAuth.js'
import { formatPercentage, getDashboard } from './api.js'
import { icons } from '../challenges/presentation.js'
import './dashboard.css'

const label = Object.fromEntries(simulatorModules.map(item => [item.path.split('/').at(-1), item.title]))
const when = value => new Date(value).toLocaleString()
function ProgressBar({ value, title }) {
  return <div className="student-progress-track" role="progressbar" aria-label={title}
    aria-valuemin={0} aria-valuemax={100} aria-valuenow={value ?? undefined}
    aria-valuetext={formatPercentage(value)}><span style={{ width: `${value ?? 0}%` }} /></div>
}

function Overview({ data }) {
  const o = data.overview
  return <section aria-labelledby="overview-heading"><h2 className="section-title" id="overview-heading">Your learning overview</h2>
    <p>Current active challenge catalog: {o.solvedChallenges} of {o.availableChallenges} solved. Lifetime attempts include inactive challenges.</p>
    <div className="student-stat-grid">
      <Card title="Challenges solved"><strong>{o.solvedChallenges} / {o.availableChallenges}</strong><small>Current catalog</small></Card>
      <Card title="Points earned"><strong>{o.earnedPoints} / {o.availablePoints}</strong><small>Best score per active challenge</small></Card>
      <Card title="Valid attempts"><strong>{o.totalAttempts}</strong><small>{o.correctAttempts} correct · {o.incorrectAttempts} incorrect, lifetime</small></Card>
      <Card title="Answer accuracy"><strong>{formatPercentage(o.accuracyPercentage)}</strong><small>Correct lifetime attempts / all lifetime attempts</small></Card>
    </div>
    <p>Current catalog completion: {formatPercentage(o.completionPercentage)}</p>
    <ProgressBar value={o.completionPercentage} title="Current challenge catalog completion" />
  </section>
}

function ModuleProgress({ rows }) {
  return <section aria-labelledby="module-progress-heading"><h2 className="section-title" id="module-progress-heading">Progress by simulator</h2>
    <div className="student-module-grid">{rows.map(row => <Card key={row.module} title={label[row.module]}>
      <span className="student-module-icon" aria-hidden="true">{icons[row.module]}</span>
      <p>{row.solvedChallenges} of {row.availableChallenges} active challenges solved · {row.earnedPoints} / {row.availablePoints} points</p>
      <ProgressBar value={row.completionPercentage} title={`${label[row.module]} completion`} />
      <p>{formatPercentage(row.completionPercentage)} complete</p>
      <div className="student-action-row"><Link className="text-link" to={`/challenges?module=${row.module}`}>Practice challenges</Link><Link className="text-link" to={`/simulators/${row.module}`}>Open simulator</Link></div>
    </Card>)}</div>
  </section>
}

function Performance({ data }) {
  const { overview: o, difficulties } = data
  return <section className="student-two-column" aria-label="Challenge levels and answer performance">
    <Card title="Progress by difficulty"><div className="student-level-list">{difficulties.map(row => <div key={row.difficulty}>
      <strong>{row.difficulty[0].toUpperCase() + row.difficulty.slice(1)}</strong>
      <span>{row.solvedChallenges} / {row.availableChallenges} solved · {formatPercentage(row.completionPercentage)}</span>
      <ProgressBar value={row.completionPercentage} title={`${row.difficulty} challenge completion`} />
    </div>)}</div></Card>
    <Card title="Lifetime answer performance">{o.totalAttempts ? <>
      <p>{o.correctAttempts} correct · {o.incorrectAttempts} incorrect · {formatPercentage(o.accuracyPercentage)} accuracy</p>
      <div className="student-performance-bar" role="img" aria-label={`${o.correctAttempts} correct and ${o.incorrectAttempts} incorrect out of ${o.totalAttempts} lifetime attempts`}>
        <span style={{ width: `${o.accuracyPercentage}%` }} /></div>
      <p>Each valid submission counts once. Repeated correct answers do not increase best points.</p>
    </> : <p>No challenge attempts yet. Accuracy becomes available after your first submission.</p>}</Card>
  </section>
}

function Activity({ data }) {
  return <section className="student-two-column" aria-label="Recent learning">
    <Card title="Recent learning activity">{data.recentActivity.length ? <ol className="student-activity-list">{data.recentActivity.map(item => <li key={`${item.type}:${item.id}`}>
      <span><span aria-hidden="true">{item.type === 'attempt' ? item.isCorrect ? '✓ ' : '× ' : '▣ '}</span>{item.type === 'attempt' ? item.isCorrect ? 'Correct challenge attempt' : 'Incorrect challenge attempt' : 'Saved simulation'}</span>
      <Link to={item.path}>{item.title}</Link>
      <small>{item.type === 'attempt' ? `${item.score}/${item.maxScore} points · ` : ''}{when(item.at)}</small>
    </li>)}</ol> : <p>No recorded learning activity yet. Try a challenge or save a simulator configuration.</p>}</Card>
    <Card title="Recent saved simulations">{data.recentSavedSimulations.length ? <ol className="student-activity-list">{data.recentSavedSimulations.map(item => <li key={item.id}>
      <Link to={item.path}>{item.title}</Link><span>{label[item.module]} · {item.algorithm}</span><small>Updated {when(item.updatedAt)}</small>
    </li>)}</ol> : <p>No saved simulations yet. You can save valid inputs from any simulator.</p>}
      <Link className="text-link" to="/saved-simulations">View all saved simulations</Link></Card>
  </section>
}

function Recommendations({ rows }) {
  if (!rows.length) return null
  return <section aria-labelledby="recommendations-heading"><h2 className="section-title" id="recommendations-heading">Continue learning</h2>
    <div className="student-recommendations">{rows.map(row => <Card key={row.path} title={row.title}>
      <p>{row.reason}</p><Link className="text-link" to={row.path}>Continue learning</Link>
    </Card>)}</div></section>
}

function StudentProgress({ userId }) {
  const { expire } = useAuth()
  const [state, setState] = useState(null)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    getDashboard(controller.signal).then(data => {
      if (!controller.signal.aborted) setState({ data })
    }).catch(error => {
      if (controller.signal.aborted) return
      if (error.status === 401) expire(userId)
      setState({ error: error.message })
    })
    return () => controller.abort()
  }, [userId, retry, expire])
  return <div className="student-progress">
    {!state && <p role="status">Loading your progress…</p>}
    {state?.error && <Card title="Personal progress unavailable"><p role="alert">{state.error}</p><Button onClick={() => { setState(null); setRetry(value => value + 1) }}>Retry progress</Button></Card>}
    {state?.data && <><div className="student-action-row"><Button className="button-secondary" onClick={() => { setState(null); setRetry(value => value + 1) }}>Refresh progress</Button><Link className="text-link" to="/challenges/history">View attempt history</Link></div>
      {state.data.recommendations[0] && <p><Link className="text-link" to={state.data.recommendations[0].path}>Continue learning: {state.data.recommendations[0].title}</Link></p>}
      <Overview data={state.data} /><ModuleProgress rows={state.data.modules} />
      <Performance data={state.data} /><Recommendations rows={state.data.recommendations} /><Activity data={state.data} />
    </>}
  </div>
}

export default function StudentProgressRoute() {
  const { user } = useAuth()
  return user ? <StudentProgress key={user.id} userId={user.id} /> : null
}
