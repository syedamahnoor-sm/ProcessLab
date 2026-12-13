import { useState } from 'react'
import { compareMemory, memoryLeaders } from '../../algorithms/memoryMetrics.js'
import { memoryAllocation } from '../../modules.js'
import Button from '../Button.jsx'
import ResultsTable from './ResultsTable.jsx'
import SimulationPanel from './SimulationPanel.jsx'

const measures = [
  { key: 'allocated', label: 'Allocated' },
  { key: 'unallocated', label: 'Unallocated' },
  { key: 'used', label: 'Used (KB)' },
  { key: 'free', label: 'Free (KB)' },
  { key: 'utilization', label: 'Memory utilization', percent: true },
  { key: 'success', label: 'Allocation success', percent: true },
  { key: 'largest', label: 'Largest free block (KB)' },
  { key: 'regions', label: 'Free regions' },
  { key: 'external', label: 'External fragmentation indicator', percent: true },
]

const objectives = [
  ['success', 'Highest allocation success'],
  ['utilization', 'Highest memory utilization'],
  ['external', 'Lowest external fragmentation indicator'],
  ['largest', 'Largest contiguous free block'],
]

function ComparisonResults({ rows }) {
  const columns = [{ key: 'id', label: 'Measure' }, ...rows.map(row => ({ key: row.id, label: row.id }))]
  const table = measures.map(({ key, label, percent }) => {
    const values = { id: label }
    for (const row of rows) values[row.id] = percent ? row[key].toFixed(2) + '%' : row[key]
    return values
  })

  return (
    <div className="cpu-comparison-results">
      <ResultsTable caption="Memory algorithm comparison" columns={columns} rows={table} />
      {objectives.slice(0, 2).map(([key]) => (
        <figure className="cpu-comparison-chart" key={key}>
          <figcaption>{key === 'success' ? 'Allocation success' : 'Memory utilization'} (0 to 100%)</figcaption>
          <ul className="cpu-chart-bars">
            {rows.map(row => (
              <li key={row.id}>
                <span>{row.id}</span>
                <span className="cpu-bar-track" aria-hidden="true">
                  <span style={{ width: row[key] + '%' }} />
                </span>
                <strong>{row[key].toFixed(2)}%</strong>
              </li>
            ))}
          </ul>
        </figure>
      ))}
      <div className="cpu-comparison-notes">
        <h3 className="font-semibold">Results by objective</h3>
        <dl>
          {objectives.map(([key, label]) => {
            const names = memoryLeaders(rows, key)
            return <div key={key}><dt>{label}</dt><dd>{names.join(', ')}{names.length > 1 && ' (tie)'}</dd></div>
          })}
        </dl>
        <p className="card-copy">The indicator measures how spread out free space is. It is zero when no space remains.
          Higher utilization can leave less room for a large request. The preferred strategy depends on the workload and objective.</p>
      </div>
    </div>
  )
}

export default function MemoryComparison({ blocks, processes, onCheck }) {
  const [selected, setSelected] = useState(memoryAllocation.algorithms)
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')

  function toggle(name) {
    setRows(null)
    setError('')
    setSelected(memoryAllocation.algorithms.filter(item =>
      item === name ? !selected.includes(item) : selected.includes(item)))
  }

  function compare() {
    onCheck()
    try {
      setRows(compareMemory(selected, blocks, processes))
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <SimulationPanel title="Compare algorithms" description="Run two or three strategies on the same inputs without changing playback.">
      <fieldset className="cpu-comparison-options">
        <legend>Algorithms to compare</legend>
        {memoryAllocation.algorithms.map(name => (
          <label key={name}>
            <input type="checkbox" checked={selected.includes(name)} onChange={() => toggle(name)} />
            {name}
          </label>
        ))}
      </fieldset>
      <Button onClick={compare}>Compare algorithms</Button>
      <p role="status" className="validation-status" data-invalid={Boolean(error)}>
        {error || (rows && 'Compared ' + rows.length + ' algorithms.')}
      </p>
      {rows && <ComparisonResults rows={rows} />}
    </SimulationPanel>
  )
}
