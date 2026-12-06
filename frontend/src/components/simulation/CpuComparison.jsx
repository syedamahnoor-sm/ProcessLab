import { useState } from 'react'
import { bestAlgorithms } from '../../algorithms/cpuMetrics.js'
import FormField from './FormField.jsx'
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

export default function CpuComparison({ rows }) {
  const [metric, setMetric] = useState('averageWaiting')
  const label = objectives.find(({ key }) => key === metric).label
  const maximum = Math.max(...rows.map((row) => row[metric]))

  return (
    <div className="cpu-comparison-results">
      <ResultsTable columns={columns} caption="CPU algorithm comparison" rows={rows.map((row) => ({
        ...row,
        averageWaiting: row.averageWaiting.toFixed(2),
        averageTurnaround: row.averageTurnaround.toFixed(2),
        averageResponse: row.averageResponse.toFixed(2),
        utilization: `${row.utilization.toFixed(2)}%`,
        throughput: row.throughput.toPrecision(4),
      }))} />

      <figure className="cpu-comparison-chart">
        <figcaption>Compare average times</figcaption>
        <FormField label="Chart metric">
          <select value={metric} onChange={(event) => setMetric(event.target.value)}>
            {objectives.slice(0, 3).map(({ key, label: name }) => <option key={key} value={key}>{name}</option>)}
          </select>
        </FormField>
        <p className="field-help">{label} in time units. {maximum ? `Scale: 0 to ${maximum.toFixed(2)}.` : 'All values are zero.'}</p>
        <ul className="cpu-chart-bars">
          {rows.map((row) => (
            <li key={row.id}>
              <span>{row.id}</span>
              <span className="cpu-bar-track" aria-hidden="true">
                <span style={{ width: `${maximum ? row[metric] / maximum * 100 : 0}%` }} />
              </span>
              <strong>{row[metric].toFixed(2)}</strong>
            </li>
          ))}
        </ul>
      </figure>

      <div className="cpu-comparison-notes">
        <h3 className="font-semibold">Best results by objective</h3>
        <dl>
          {objectives.map(({ key, label: name, higher }) => {
            const best = bestAlgorithms(rows, key, higher)
            return (
              <div key={key}>
                <dt>{higher ? 'Highest' : 'Lowest'} {name.toLowerCase()}</dt>
                <dd>{best.length === rows.length ? 'All selected algorithms tie' : best.join(', ')}
                  {best.length > 1 && best.length < rows.length ? ' (tie)' : ''}</dd>
              </div>
            )
          })}
        </dl>
        <p className="card-copy">Different algorithms optimize different objectives. Lower waiting, turnaround, and response times are generally desirable. Higher utilization and throughput are generally desirable. Equal results are possible.</p>
        <p className="card-copy">Results depend on arrivals, burst times, priorities, and the Round Robin quantum. The model assumes one CPU and zero context-switch overhead.</p>
      </div>
    </div>
  )
}
