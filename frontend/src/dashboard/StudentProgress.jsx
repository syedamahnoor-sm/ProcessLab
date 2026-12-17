import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'
import Icon from '../components/Icon.jsx'
import ModuleIcon from '../components/ModuleIcon.jsx'
import { simulatorModules } from '../modules.js'
import { useAuth } from '../auth/useAuth.js'
import { formatPercentage, getDashboard } from './api.js'
import './dashboard.css'

const label = Object.fromEntries(simulatorModules.map(item => [item.path.split('/').at(-1), item.title]))
const when = value => new Date(value).toLocaleString()
function ProgressBar({ value, title }) {
  return <div className="student-progress-track" role="progressbar" aria-label={title}
    aria-valuemin={0} aria-valuemax={100} aria-valuenow={value ?? undefined}
    aria-valuetext={formatPercentage(value)}><span style={{ width: `${value ?? 0}%` }} /></div>
}

function Overview({ data, onRefresh }) {
  const o = data.overview
  return (
    <section className="progress-overview" aria-labelledby="overview-heading">
      <div className="progress-head">
        <div>
          <h2 className="section-title" id="overview-heading">Your learning overview</h2>
          <p className="card-copy">Current active challenge catalog: {o.solvedChallenges} of {o.availableChallenges} solved. Lifetime attempts include inactive challenges.</p>
        </div>
        <div className="progress-head-actions">
          <Button className="button-secondary button-sm" onClick={onRefresh}><Icon name="refresh" size={15} />Refresh progress</Button>
          <Link className="arrow-link" to="/challenges/history">View attempt history <Icon name="arrowRight" size={15} /></Link>
        </div>
      </div>
      <div className="progress-completion">
        <div className="progress-completion-label">
          <span className="kicker">Current catalog completion</span>
          <strong className="num">{formatPercentage(o.completionPercentage)}</strong>
        </div>
        <ProgressBar value={o.completionPercentage} title="Current challenge catalog completion" />
        <p className="sr-only">Current catalog completion: {formatPercentage(o.completionPercentage)}</p>
      </div>
      <dl className="metric-hero student-stat-grid">
        <div className="metric-card"><dt>Challenges solved</dt><dd className="metric-value">{o.solvedChallenges} <small>/ {o.availableChallenges}</small></dd><dd className="field-help">Current catalog</dd></div>
        <div className="metric-card"><dt>Points earned</dt><dd className="metric-value">{o.earnedPoints} <small>/ {o.availablePoints}</small></dd><dd className="field-help">Best score per active challenge</dd></div>
        <div className="metric-card"><dt>Valid attempts</dt><dd className="metric-value">{o.totalAttempts}</dd><dd className="field-help">{o.correctAttempts} correct · {o.incorrectAttempts} incorrect, lifetime</dd></div>
        <div className="metric-card"><dt>Answer accuracy</dt><dd className="metric-value">{formatPercentage(o.accuracyPercentage)}</dd><dd className="field-help">Correct lifetime attempts / all lifetime attempts</dd></div>
      </dl>
    </section>
  )
}

function ModuleProgress({ rows }) {
  return (
    <section aria-labelledby="module-progress-heading">
      <h2 className="section-title" id="module-progress-heading">Progress by simulator</h2>
      <ul className="module-progress-list">
        {rows.map(row => (
          <li key={row.module}>
            <ModuleIcon module={row.module} tile size={18} />
            <div className="module-progress-main">
              <h3>{label[row.module]}</h3>
              <p>{row.solvedChallenges} of {row.availableChallenges} active challenges solved · {row.earnedPoints} / {row.availablePoints} points</p>
            </div>
            <div className="module-progress-bar">
              <ProgressBar value={row.completionPercentage} title={`${label[row.module]} completion`} />
              <span className="num">{formatPercentage(row.completionPercentage)} complete</span>
            </div>
            <div className="module-progress-links">
              <Link className="text-link" to={`/challenges?module=${row.module}`}>Practice challenges</Link>
              <Link className="text-link" to={`/simulators/${row.module}`}>Open simulator</Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Performance({ data }) {
  const { overview: o, difficulties } = data
  return (
    <section className="student-two-column" aria-label="Challenge levels and answer performance">
      <Card title="Progress by difficulty">
        <div className="student-level-list">{difficulties.map(row => (
          <div key={row.difficulty}>
            <span className="difficulty" data-level={row.difficulty}>
              <span className="difficulty-bars" aria-hidden="true"><i /><i /><i /></span>
              <strong>{row.difficulty[0].toUpperCase() + row.difficulty.slice(1)}</strong>
            </span>
            <span className="num">{row.solvedChallenges} / {row.availableChallenges} solved · {formatPercentage(row.completionPercentage)}</span>
            <ProgressBar value={row.completionPercentage} title={`${row.difficulty} challenge completion`} />
          </div>
        ))}</div>
      </Card>
      <Card title="Lifetime answer performance">{o.totalAttempts ? <>
        <p className="num">{o.correctAttempts} correct · {o.incorrectAttempts} incorrect · {formatPercentage(o.accuracyPercentage)} accuracy</p>
        <div className="student-performance-bar" role="img" aria-label={`${o.correctAttempts} correct and ${o.incorrectAttempts} incorrect out of ${o.totalAttempts} lifetime attempts`}>
          <span style={{ width: `${o.accuracyPercentage}%` }} /></div>
        <p className="performance-legend" aria-hidden="true"><span data-tone="ok">Correct</span><span data-tone="bad">Incorrect</span></p>
        <p className="card-copy">Each valid submission counts once. Repeated correct answers do not increase best points.</p>
      </> : <p className="card-copy">No challenge attempts yet. Accuracy becomes available after your first submission.</p>}</Card>
    </section>
  )
}

function Activity({ data }) {
  return (
    <section className="student-two-column" aria-label="Recent learning">
      <Card title="Recent learning activity">{data.recentActivity.length ? (
        <ol className="student-activity-list">{data.recentActivity.map(item => (
          <li key={`${item.type}:${item.id}`} data-kind={item.type === 'attempt' ? (item.isCorrect ? 'correct' : 'incorrect') : 'saved'}>
            <span className="activity-icon" aria-hidden="true"><Icon name={item.type === 'attempt' ? item.isCorrect ? 'check' : 'x' : 'bookmark'} size={14} /></span>
            <span className="activity-kind">{item.type === 'attempt' ? item.isCorrect ? 'Correct challenge attempt' : 'Incorrect challenge attempt' : 'Saved simulation'}</span>
            <Link to={item.path}>{item.title}</Link>
            <small>{item.type === 'attempt' ? `${item.score}/${item.maxScore} points · ` : ''}{when(item.at)}</small>
          </li>
        ))}</ol>
      ) : <p className="card-copy">No recorded learning activity yet. Try a challenge or save a simulator configuration.</p>}</Card>
      <Card title="Recent saved simulations" actions={<Link className="arrow-link" to="/saved-simulations">View all saved simulations <Icon name="arrowRight" size={15} /></Link>}>
        {data.recentSavedSimulations.length ? (
          <ol className="student-activity-list">{data.recentSavedSimulations.map(item => (
            <li key={item.id} data-kind="saved">
              <span className="activity-icon" aria-hidden="true"><ModuleIcon module={item.module} size={14} /></span>
              <Link to={item.path}>{item.title}</Link>
              <span className="activity-kind">{label[item.module]} · {item.algorithm}</span>
              <small>Updated {when(item.updatedAt)}</small>
            </li>
          ))}</ol>
        ) : <p className="card-copy">No saved simulations yet. You can save valid inputs from any simulator.</p>}
      </Card>
    </section>
  )
}

function Recommendations({ rows }) {
  if (!rows.length) return null
  return (
    <section aria-labelledby="recommendations-heading">
      <h2 className="section-title" id="recommendations-heading">Continue learning</h2>
      <ul className="student-recommendations">{rows.map(row => (
        <li key={row.path}>
          <h3>{row.title}</h3>
          <p>{row.reason}</p>
          <Link className="arrow-link" to={row.path}>Continue learning <Icon name="arrowRight" size={15} /></Link>
        </li>
      ))}</ul>
    </section>
  )
}

function ProgressSkeleton() {
  return (
    <div className="skeleton-group" aria-hidden="true">
      <span className="skeleton" style={{ width: '14rem', height: '1.4rem' }} />
      <span className="skeleton" style={{ height: '0.6rem' }} />
      <div className="student-skeleton-grid">
        {[1, 2, 3, 4].map(key => <span key={key} className="skeleton skeleton-block" />)}
      </div>
      {[1, 2, 3].map(key => <span key={key} className="skeleton skeleton-row" />)}
    </div>
  )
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
  const reload = () => { setState(null); setRetry(value => value + 1) }
  const next = state?.data?.recommendations[0]
  return <div className="student-progress">
    {!state && <><p role="status" className="loading-status">Loading your progress…</p><ProgressSkeleton /></>}
    {state?.error && (
      <div className="notice" data-tone="error">
        <Icon name="alert" size={20} />
        <div className="notice-body">
          <strong>Personal progress unavailable</strong>
          <p role="alert">{state.error}</p>
          <div><Button className="button-secondary button-sm" onClick={reload}><Icon name="refresh" size={15} />Retry progress</Button></div>
        </div>
      </div>
    )}
    {state?.data && <>
      {next && (
        <Link className="next-up" to={next.path}>
          <span className="kicker">Next up</span>
          <strong>Continue learning: {next.title}</strong>
          <span className="next-up-reason">{next.reason}</span>
          <Icon name="arrowRight" size={20} />
        </Link>
      )}
      <Overview data={state.data} onRefresh={reload} />
      <ModuleProgress rows={state.data.modules} />
      <Performance data={state.data} />
      <Recommendations rows={state.data.recommendations} />
      <Activity data={state.data} />
    </>}
  </div>
}

export default function StudentProgressRoute() {
  const { user } = useAuth()
  return user ? <StudentProgress key={user.id} userId={user.id} /> : null
}
