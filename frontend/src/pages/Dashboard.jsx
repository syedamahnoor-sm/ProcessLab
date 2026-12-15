import { Link } from 'react-router'
import Card from '../components/Card.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { practiceModules, simulatorModules } from '../modules.js'

export default function Dashboard() {
  return (
    <>
      <PageHeader title="Welcome to the workspace">
        Explore how operating systems schedule processes, manage memory, and coordinate shared resources.
        Run CPU Scheduling, Memory Allocation, Page Replacement or Deadlock Avoidance. Calculate disk scheduling results.
      </PageHeader>
      <section aria-labelledby="simulators-heading">
        <h2 className="section-title" id="simulators-heading">Simulators</h2>
        <div className="module-grid">
          {simulatorModules.map(({ path, title, description, algorithms, available, executionOnly }) => (
            <Card title={title} key={path} className="workspace-card">
              <p className="card-copy">{description}</p>
              <p className="algorithm-summary">
                <strong>{available ? 'Available algorithms' : executionOnly ? 'Execution available' : 'Planned algorithms'}</strong> {algorithms.join(', ')}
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
              <p className="card-copy">Planned</p>
              <Link className="text-link" to={path}>About {title}</Link>
            </Card>
          ))}
        </div>
      </section>
    </>
  )
}
