import EmptyState from './EmptyState.jsx'
import MetricCard from './MetricCard.jsx'
import ResultsTable from './ResultsTable.jsx'
import SimulationPanel from './SimulationPanel.jsx'

const columns = [
  { key: 'id', label: 'Process' },
  { key: 'arrivalTime', label: 'Arrival' },
  { key: 'burstTime', label: 'Burst' },
  { key: 'firstExecutionTime', label: 'First run' },
  { key: 'completionTime', label: 'Completion' },
  { key: 'turnaroundTime', label: 'Turnaround' },
  { key: 'waitingTime', label: 'Waiting' },
  { key: 'responseTime', label: 'Response' },
]

export default function CpuPerformance({ metrics }) {
  return (
    <SimulationPanel title="Final performance metrics"
      description={metrics ? 'These values describe the complete run and stay fixed during playback. Durations are in time units.' : undefined}>
      {metrics ? (
        <>
          <dl className="metric-hero">
            <MetricCard label="Average waiting time" value={metrics.averageWaiting.toFixed(2)} explanation="Time spent ready but off the CPU." />
            <MetricCard label="Average turnaround time" value={metrics.averageTurnaround.toFixed(2)} explanation="Time from arrival to completion." />
            <MetricCard label="Average response time" value={metrics.averageResponse.toFixed(2)} explanation="Time from arrival to first execution." />
            <MetricCard label="CPU utilization" value={metrics.utilization.toFixed(2)} unit="%" explanation="Share of elapsed time the CPU is busy." />
          </dl>
          <dl className="metric-strip mb-4">
            <div><dt>Elapsed</dt><dd>{metrics.totalTime}</dd></div>
            <div><dt>CPU busy</dt><dd>{metrics.busyTime}</dd></div>
            <div><dt>CPU idle</dt><dd>{metrics.idleTime}</dd></div>
            <div><dt>Throughput</dt><dd>{metrics.throughput.toPrecision(4)} <small>processes / time unit</small></dd></div>
          </dl>
          <h3 className="kicker mb-2">Per-process performance</h3>
          <ResultsTable columns={columns} rows={metrics.processes} caption="Per-process performance and completion times" />
        </>
      ) : <EmptyState message="Run a simulation to calculate performance metrics." />}
    </SimulationPanel>
  )
}
