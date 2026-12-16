import { Link } from 'react-router'
import Card from '../components/Card.jsx'
import StudentProgress from '../dashboard/StudentProgress.jsx'
import { useAuth } from '../auth/useAuth.js'
import PageHeader from '../components/PageHeader.jsx'
import { practiceModules, simulatorModules } from '../modules.js'

export default function Dashboard() {
  const { user, isLoading, authenticationStatus } = useAuth()
  return (
    <>
      <PageHeader title={user ? `Welcome back, ${user.name}` : 'Welcome to the workspace'}>
        Explore how operating systems schedule processes, manage memory, and coordinate shared resources.
        Run CPU Scheduling, Memory Allocation, Page Replacement, Deadlock Avoidance or Disk Scheduling.
      </PageHeader>
      {user && <div className="student-action-row"><Link className="text-link" to="/challenges">Browse challenges</Link><Link className="text-link" to="/challenges/history">Review attempts</Link></div>}
      {isLoading && <p role="status">Checking your session…</p>}
      {!isLoading && !user && <Card title="Make this workspace yours"><p>All five simulators and public challenges are available as a guest. Sign in to save simulations, submit challenge answers and track progress.</p><div className="student-action-row"><Link className="text-link" to="/login" state={{ from: '/dashboard' }}>Sign in</Link><Link className="text-link" to="/register" state={{ from: '/dashboard' }}>Create account</Link></div>{authenticationStatus === 'unavailable' && <p role="status">Account services are temporarily unavailable. Guest learning remains available.</p>}</Card>}
      {user && <StudentProgress />}
      <section aria-labelledby="simulators-heading">
        <h2 className="section-title" id="simulators-heading">Simulators</h2>
        <div className="module-grid">
          {simulatorModules.map(({ path, title, description, algorithms, available }) => (
            <Card title={title} key={path} className="workspace-card">
              <p className="card-copy">{description}</p>
              <p className="algorithm-summary">
                <strong>{available ? 'Available algorithms' : 'Planned algorithms'}</strong> {algorithms.join(', ')}
              </p>
              <Link className="text-link" to={path}>Explore {title}</Link>
            </Card>
          ))}
        </div>
      </section>
      <section className="mt-8" aria-labelledby="practice-heading">
        <h2 className="section-title" id="practice-heading">Practice and saved work</h2>
        <div className="module-grid">
          {practiceModules.map(({ path, title, description }) => (
            <Card title={title} key={path} className="workspace-card">
              <p className="card-copy">{description}</p>
              {path === '/challenges' && <p className="algorithm-summary">Practice with curated questions. Sign in to record evaluated attempts, feedback and your best score.</p>}
              <Link className="text-link" to={path}>{path === '/challenges' ? 'Browse challenges' : `Open ${title}`}</Link>
            </Card>
          ))}
        </div>
      </section>
    </>
  )
}
