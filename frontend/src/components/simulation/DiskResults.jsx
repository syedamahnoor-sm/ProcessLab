import MetricCard from './MetricCard.jsx'
import ResultsTable from './ResultsTable.jsx'
import SimulationPanel from './SimulationPanel.jsx'

const columns = [
  { key: 'link', label: 'Event' },
  { key: 'type', label: 'Operation' },
  { key: 'request', label: 'Request' },
  { key: 'previous', label: 'From' },
  { key: 'destination', label: 'To' },
  { key: 'distance', label: 'Distance' },
  { key: 'cumulative', label: 'Cumulative' },
  { key: 'direction', label: 'Movement' },
  { key: 'explanation', label: 'Reason' },
]

const labels = { service: 'Service', boundary: 'Physical boundary', wrap: 'Circular wrap' }

export default function DiskResults({ result, step, onSelect }) {
  const rows = result.events.map(event => ({
    ...event, id: event.number,
    link: <button type="button" className="text-link" onClick={() => onSelect(event.number)}
      aria-current={step === event.number ? 'step' : undefined}>
      {step === event.number ? 'Current ' : 'View '}{event.number}
    </button>,
    type: labels[event.type], request: event.requestId ?? 'None',
    direction: event.direction ?? 'Stationary',
  }))

  return (
    <>
      <SimulationPanel title={result.algorithm + ' final servicing order'} description={result.explanation}>
        <ol className="sequence-line disk-order" aria-label="Final servicing order">
          {result.serviceOrder.map((request, index) => (
            <li key={request.id}><span className="sr-only">{index + 1}. </span>{request.id} <small>{request.cylinder}</small></li>
          ))}
        </ol>
        <h3 className="kicker mt-4">Head path in cylinders</h3>
        <p className="disk-path">
          Start {result.initialHead}
          {result.events.map(event => (
            <span key={event.number}> &rarr; {event.destination} ({event.requestId ?? labels[event.type]})</span>
          ))}
        </p>
      </SimulationPanel>
      <SimulationPanel title={result.algorithm + ' final movement summary'}
        description="Distances count cylinders, not milliseconds. Average movement divides total travel by the original request count.">
        <dl className="simulation-metrics metric-hero disk-final">
          <MetricCard label="Initial head" value={result.initialHead} />
          <MetricCard label="Total movement" value={result.totalMovement} unit="cylinders" />
          <MetricCard label="Average per request" value={Number(result.averageMovement.toFixed(3))} unit="cylinders" />
          <MetricCard label="Final head" value={result.finalHead} />
          <MetricCard label="Serviced / total requests" value={result.servicedCount + ' / ' + result.totalRequests} />
          <MetricCard label="Remaining requests" value={result.remainingCount} />
          <MetricCard label="Events including service" value={result.events.length} />
          {['SCAN', 'C-SCAN'].includes(result.algorithm) &&
            <MetricCard label="Extra boundary travel" value={result.boundaryDistance} unit="cylinders" />}
          {result.algorithm === 'C-SCAN' &&
            <MetricCard label="Circular wrap" value={result.wrapDistance} unit="cylinders" />}
          {['SCAN', 'LOOK'].includes(result.algorithm) &&
            <MetricCard label="Sweep reversals" value={result.reversals} />}
        </dl>
      </SimulationPanel>
      <SimulationPanel title="Movement events" description="Select an event to pause and inspect it. Scroll sideways for each decision. A stationary service completes a request with zero travel.">
        <div className="disk-events">
          <ResultsTable caption="Disk movements and request services in cylinders" columns={columns} rows={rows} />
        </div>
      </SimulationPanel>
    </>
  )
}
