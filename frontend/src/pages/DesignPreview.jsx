import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { simulatorModules } from '../modules.js'

export default function DesignPreview() {
  return (
    <>
      <section className="intro" aria-label="Workspace preview">
        <div>
          <p className="eyebrow">Workspace preview</p>
          <PageHeader title="Explore operating systems">
            ProcessLab is a learning workspace for studying how operating systems schedule processes,
            manage memory, and coordinate shared resources.
          </PageHeader>
          <Button href="#planned-modules">View planned simulators <span aria-hidden="true">&darr;</span></Button>
        </div>
        <figure className="process-figure">
          <figcaption>Process lifecycle</figcaption>
          <ol className="process-flow">
            <li><span>01</span>Ready</li>
            <li><span>02</span>Running</li>
            <li><span>03</span>Terminated</li>
          </ol>
          <p>A process waits for CPU time, runs, then exits when it finishes.</p>
        </figure>
      </section>
      <div className="preview-grid">
        <div id="planned-modules" tabIndex={-1}>
          <Card title="Planned simulators">
            <p className="card-copy">Five modules for exploring core operating system concepts.</p>
            <table className="module-table">
              <thead><tr><th scope="col">Simulator</th><th scope="col">Availability</th></tr></thead>
              <tbody>
                {simulatorModules.map((module) => (
                  <tr key={module}><th scope="row">{module}</th><td>Planned</td></tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
        <Card title="About the lab" className="about-card">
          <p className="card-copy">An undergraduate Web Engineering project at Lahore Garrison University.</p>
          <p className="card-copy">The workspace will pair interactive simulations with guided practice for operating systems students.</p>
        </Card>
      </div>
    </>
  )
}
