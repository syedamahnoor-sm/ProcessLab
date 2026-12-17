import { memoryMetrics } from '../../algorithms/memoryMetrics.js'
import MetricCard from './MetricCard.jsx'
import SimulationPanel from './SimulationPanel.jsx'

export default function MemoryPerformance({ result }) {
  const m = memoryMetrics(result)
  return (
    <SimulationPanel title="Final performance metrics"
      description="These values describe the completed run and stay fixed during playback.">
      <div className="capacity-bar" role="img"
        aria-label={`${m.used} KB used and ${m.free} KB free of ${m.total} KB total capacity`}>
        <span className="capacity-used" style={{ width: (m.total ? m.used / m.total * 100 : 0) + '%' }} />
      </div>
      <p className="capacity-legend field-help"><span>Used {m.used} KB</span><span>Free {m.free} KB</span><span>Capacity {m.total} KB</span></p>
      <dl className="metric-hero">
        <MetricCard label="Memory utilization" value={m.utilization.toFixed(2)} unit="%"
          explanation="Used memory as a share of total capacity." />
        <MetricCard label="Allocation success" value={m.success.toFixed(2)} unit="%"
          explanation="Allocated processes as a share of all requests." />
        <MetricCard label="External fragmentation indicator" value={m.external.toFixed(2)} unit="%"
          explanation={m.free ? 'Share of free memory outside the largest free region. This measures spread, not unusable space.'
            : 'No free memory remains, so the indicator is zero by convention.'} />
        <MetricCard label="Internal fragmentation" value={m.internal} unit="KB"
          explanation="This model assigns exact request sizes. Real systems may round sizes or require alignment." />
      </dl>
      <dl className="metric-strip">
        <div><dt>Total capacity</dt><dd>{m.total} <small>KB</small></dd></div>
        <div><dt>Total requested</dt><dd>{m.requested} <small>KB</small></dd></div>
        <div><dt>Used memory</dt><dd>{m.used} <small>KB</small></dd></div>
        <div><dt>Free memory</dt><dd>{m.free} <small>KB</small></dd></div>
        <div><dt>Allocated</dt><dd>{m.allocated}</dd></div>
        <div><dt>Unallocated</dt><dd>{m.unallocated}</dd></div>
        <div><dt>Largest free block</dt><dd>{m.largest} <small>KB</small></dd></div>
        <div><dt>Free regions</dt><dd>{m.regions}</dd></div>
      </dl>
    </SimulationPanel>
  )
}
