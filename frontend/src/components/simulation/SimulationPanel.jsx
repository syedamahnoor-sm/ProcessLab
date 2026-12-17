import Card from '../Card.jsx'

// variant: "stage" for the main visualization surface, "quiet" for secondary details.
export default function SimulationPanel({ title, description, children, variant, actions }) {
  return (
    <Card title={title} description={description} actions={actions}
      className={'simulation-panel' + (variant ? ' panel-' + variant : '')}>
      <div className="simulation-panel-content">{children}</div>
    </Card>
  )
}
