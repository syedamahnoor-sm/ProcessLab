import Button from '../components/Button.jsx'
import Card from '../components/Card.jsx'
import PageHeader from '../components/PageHeader.jsx'

export default function ModulePage({ module }) {
  return (
    <div className="module-page">
      <Button to="/dashboard" className="button-secondary">Back to workspace</Button>
      <div className="mt-6">
        <PageHeader title={module.title}>{module.description}</PageHeader>
      </div>
      <Card title={module.algorithms ? 'Simulator area' : 'Availability'} className="module-placeholder">
        <p className="card-copy">
          {module.algorithms
            ? 'The interactive simulator is planned for a future phase.'
            : 'This feature is planned for a future phase.'}
        </p>
        {module.algorithms && (
          <>
            <h3 className="mt-5 font-semibold">Planned algorithms</h3>
            <ul className="algorithm-list">
              {module.algorithms.map((algorithm) => <li key={algorithm}>{algorithm}</li>)}
            </ul>
          </>
        )}
      </Card>
    </div>
  )
}
