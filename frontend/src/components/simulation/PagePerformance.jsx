import { pageMetrics } from '../../algorithms/pageMetrics.js'
import MetricCard from './MetricCard.jsx'
import SimulationPanel from './SimulationPanel.jsx'
import PageDistribution from './PageDistribution.jsx'

export default function PagePerformance({ result }) {
  const m = pageMetrics(result)
  return (
    <SimulationPanel title="Final performance" description={result.algorithm + ' across all ' + m.total + ' references to ' + m.unique + ' distinct pages with ' + m.frameCount + ' frames.'}>
      <dl className="cpu-metric-grid">
        <MetricCard label="Page hits" value={m.hits} explanation="Requests already in memory." />
        <MetricCard label="Page faults" value={m.faults} explanation="Requests requiring a load." />
        <MetricCard label="Empty-frame loads" value={m.loads} explanation="Faults with space available." />
        <MetricCard label="Replacements" value={m.replacements} explanation="Faults that evicted a page." />
      </dl>
      <PageDistribution metrics={m} />
    </SimulationPanel>
  )
}
