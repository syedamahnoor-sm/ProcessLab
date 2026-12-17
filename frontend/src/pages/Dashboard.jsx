import { Link } from 'react-router'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import ModuleIcon, { ModuleDiagram } from '../components/ModuleIcon.jsx'
import { moduleKey } from '../components/moduleMeta.js'
import StudentProgress from '../dashboard/StudentProgress.jsx'
import { useAuth } from '../auth/useAuth.js'
import PageHeader from '../components/PageHeader.jsx'
import { practiceModules, simulatorModules } from '../modules.js'

const practiceIcons = { '/challenges': 'target', '/saved-simulations': 'bookmark' }

export default function Dashboard() {
  const { user, isLoading, authenticationStatus } = useAuth()
  return (
    <div className="dashboard">
      <PageHeader title={user ? `Welcome back, ${user.name}` : 'Welcome to the workspace'}
        eyebrow={user ? 'Your workspace' : 'Guest workspace'} icon={<Icon name="dashboard" size={14} />}
        actions={user && <>
          <Button to="/challenges" className="button-secondary"><Icon name="target" size={16} />Browse challenges</Button>
          <Button to="/challenges/history" className="button-ghost"><Icon name="history" size={16} />Review attempts</Button>
        </>}>
        Explore how operating systems schedule processes, manage memory, and coordinate shared resources.
        Run CPU Scheduling, Memory Allocation, Page Replacement, Deadlock Avoidance or Disk Scheduling.
      </PageHeader>
      {isLoading && <p role="status" className="loading-status">Checking your session…</p>}
      {!isLoading && !user && (
        <section className="guest-callout" aria-labelledby="guest-heading">
          <div>
            <h2 id="guest-heading">Make this workspace yours</h2>
            <p>All five simulators and public challenges are available as a guest. Sign in to save simulations, submit challenge answers and track progress.</p>
            {authenticationStatus === 'unavailable' && <p role="status" className="notice mt-3" data-tone="warn"><Icon name="alert" size={18} />Account services are temporarily unavailable. Guest learning remains available.</p>}
          </div>
          <div className="guest-callout-actions">
            <Button to="/register" state={{ from: '/dashboard' }} className="button-accent">Create account</Button>
            <Button to="/login" state={{ from: '/dashboard' }} className="button-secondary">Sign in</Button>
          </div>
        </section>
      )}
      {user && <StudentProgress />}
      <section className="dashboard-section" aria-labelledby="simulators-heading">
        <div className="section-head">
          <h2 className="section-title" id="simulators-heading">Simulators</h2>
          <p className="field-help">{simulatorModules.length} modules · {simulatorModules.reduce((n, m) => n + m.algorithms.length, 0)} algorithms</p>
        </div>
        <ul className="simulator-grid">
          {simulatorModules.map(({ path, title, description, algorithms, available }) => (
            <li key={path} className="simulator-card" data-module={moduleKey(path)}>
              <div className="simulator-card-art"><ModuleDiagram module={moduleKey(path)} /></div>
              <div className="simulator-card-body">
                <h3><ModuleIcon module={moduleKey(path)} tile size={16} /><Link to={path}>{title}</Link></h3>
                <p className="card-copy">{description}</p>
                <p className="algorithm-summary">
                  <span className="sr-only">{available ? 'Available algorithms' : 'Planned algorithms'}: </span>
                  {algorithms.map(name => <span key={name} className="badge">{name}</span>)}
                </p>
                <span className="arrow-link" aria-hidden="true">Explore {title} <Icon name="arrowRight" size={15} /></span>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="dashboard-section" aria-labelledby="practice-heading">
        <h2 className="section-title" id="practice-heading">Practice and saved work</h2>
        <ul className="practice-cards">
          {practiceModules.map(({ path, title, description }) => (
            <li key={path}>
              <span className="practice-icon" aria-hidden="true"><Icon name={practiceIcons[path] ?? 'folder'} size={20} /></span>
              <div>
                <h3><Link to={path}>{path === '/challenges' ? 'Browse challenges' : `Open ${title}`}</Link></h3>
                <p className="card-copy"><strong>{title}.</strong> {description}</p>
                {path === '/challenges' && <p className="field-help">Practice with curated questions. Sign in to record evaluated attempts, feedback and your best score.</p>}
                {path === '/saved-simulations' && !user && <p className="field-help"><Icon name="lock" size={13} /> Sign-in required.</p>}
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
