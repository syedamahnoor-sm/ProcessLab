import { Link } from 'react-router'
import AccountLinks from '../auth/AccountLinks.jsx'
import Button from '../components/Button.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { simulatorModules } from '../modules.js'

export default function Landing() {
  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="public-header">
        <nav className="public-container public-nav" aria-label="Public navigation">
          <Link to="/" className="public-brand">
            <img src="/processlab.svg" width="36" height="36" alt="" />ProcessLab
          </Link>
          <a className="module-nav-link" href="#modules">Modules</a>
          <Button to="/dashboard" className="button-secondary">Workspace</Button>
          <AccountLinks />
        </nav>
      </header>
      <main className="public-container public-main" id="main-content" tabIndex={-1}>
        <section className="intro" aria-label="Introduction">
          <div>
            <p className="eyebrow">Operating systems lab</p>
            <PageHeader title="Explore operating systems">
              ProcessLab is a learning workspace for understanding how computers share CPU time,
              manage memory, and coordinate resources through guided exploration and interactive simulations.
            </PageHeader>
            <Button to="/dashboard">Launch workspace <span aria-hidden="true">&rarr;</span></Button>
          </div>
          <figure className="process-figure">
            <figcaption>How a process reaches the CPU</figcaption>
            <ol className="process-flow">
              <li><span>Waits for CPU</span>Ready</li>
              <li><span>Gets CPU time</span>Running</li>
              <li><span>Finishes work</span>Terminated</li>
            </ol>
            <p>One possible path through the process lifecycle.</p>
          </figure>
        </section>
        <section id="modules" tabIndex={-1} className="public-section" aria-labelledby="module-heading">
          <h2 className="section-title" id="module-heading">Five simulation modules</h2>
          <p className="card-copy">Explore five interactive simulators and 17 operating system algorithms.</p>
          <ul className="module-index">
            {simulatorModules.map(({ path, title, description, available }) => (
              <li key={path}>
                <Link className="text-link" to={path}>{title}</Link>
                <p><strong>{available ? 'Available' : 'Planned'}</strong> &middot; {description}</p>
              </li>
            ))}
          </ul>
        </section>
        <section className="public-section learning-note" aria-labelledby="learning-heading">
          <h2 className="section-title" id="learning-heading">How ProcessLab supports learning</h2>
          <p>Step through a schedule, inspect memory placements or follow page requests. Compare algorithms on the same workload to see how their decisions differ.</p>
        </section>
      </main>
      <footer className="public-footer">
        <div className="public-container">ProcessLab &middot; Web Engineering at Lahore Garrison University</div>
      </footer>
    </>
  )
}
