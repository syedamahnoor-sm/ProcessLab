import { useState } from 'react'
import { bestAlgorithms } from '../../algorithms/cpuMetrics.js'
import AlgorithmSelector from './AlgorithmSelector.jsx'
import ComparisonBars, { Leaders } from './ComparisonBars.jsx'
import ResultsTable from './ResultsTable.jsx'

const objectives = [
  { key: 'averageWaiting', label: 'Average waiting time' },
  { key: 'averageTurnaround', label: 'Average turnaround time' },
  { key: 'averageResponse', label: 'Average response time' },
  { key: 'utilization', label: 'CPU utilization', higher: true },
  { key: 'throughput', label: 'Throughput', higher: true },
]

const columns = [
  { key: 'id', label: 'Algorithm' },
  ...objectives.map(({ key, label }) => ({ key, label })),
  { key: 'totalTime', label: 'Elapsed' },
]

const chartOptions = { 'Waiting': 'averageWaiting', 'Turnaround': 'averageTurnaround', 'Response': 'averageResponse' }

export default function CpuComparison({ rows }) {
  const [metric, setMetric] = useState('averageWaiting')
  const label = objectives.find(({ key }) => key === metric).label
  const maximum = Math.max(...rows.map((row) => row[metric]))

  return (
    <div className="cpu-comparison-results">
      <ComparisonBars rows={rows} value={row => row[metric]} format={value => value.toFixed(2)}
        leaders={bestAlgorithms(rows, metric, false)} leaderLabel="Lowest" caption="Compare average times"
        note={`${label} in time units. ${maximum ? `Scale: 0 to ${maximum.toFixed(2)}.` : 'All values are zero.'} Shorter bars are better.`}>
        <AlgorithmSelector label="Chart metric" options={Object.keys(chartOptions)}
          value={Object.keys(chartOptions).find(key => chartOptions[key] === metric)}
          onChange={name => setMetric(chartOptions[name])} />
      </ComparisonBars>

      <ResultsTable columns={columns} caption="CPU algorithm comparison" rows={rows.map((row) => ({
        ...row,
        averageWaiting: row.averageWaiting.toFixed(2),
        averageTurnaround: row.averageTurnaround.toFixed(2),
        averageResponse: row.averageResponse.toFixed(2),
        utilization: `${row.utilization.toFixed(2)}%`,
        throughput: row.throughput.toPrecision(4),
      }))} />

      <Leaders items={objectives.map(({ key, label: name, higher }) => {
        const best = bestAlgorithms(rows, key, higher)
        return {
          label: (higher ? 'Highest ' : 'Lowest ') + name.toLowerCase(),
          value: best.length === rows.length ? 'All selected algorithms tie'
            : best.join(', ') + (best.length > 1 ? ' (tie)' : ''),
        }
      })}>
        <p className="card-copy">Different algorithms optimize different objectives. Lower waiting, turnaround, and response times are generally desirable. Higher utilization and throughput are generally desirable. Equal results are possible.</p>
        <p className="card-copy">Results depend on arrivals, burst times, priorities, and the Round Robin quantum. The model assumes one CPU and zero context-switch overhead.</p>
      </Leaders>
    </div>
  )
}
