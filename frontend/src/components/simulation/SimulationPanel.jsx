import Card from '../Card.jsx'

export default function SimulationPanel({ title, description, children }) {
  return (
    <Card title={title} className="simulation-panel">
      {description && <p className="card-copy">{description}</p>}
      <div className="simulation-panel-content">{children}</div>
    </Card>
  )
}
