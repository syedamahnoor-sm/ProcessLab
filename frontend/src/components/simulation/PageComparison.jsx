import { useState } from 'react'
import { comparePages, pageLeaders } from '../../algorithms/pageMetrics.js'
import { pageReplacement } from '../../modules.js'
import Button from '../Button.jsx'
import ResultsTable from './ResultsTable.jsx'
import SimulationPanel from './SimulationPanel.jsx'
import PageDistribution from './PageDistribution.jsx'

const columns = [
  { key: 'id', label: 'Algorithm' },
  { key: 'total', label: 'References' },
  { key: 'hits', label: 'Hits' },
  { key: 'faults', label: 'Faults' },
  { key: 'loads', label: 'Empty-frame loads' },
  { key: 'replacements', label: 'Replacements' },
  { key: 'hitRatio', label: 'Hit ratio' },
  { key: 'faultRatio', label: 'Fault ratio' },
]

function leaders(rows, key) {
  const names = pageLeaders(rows, key)
  return names.join(', ') + (names.length > 1 ? ' (tie)' : '')
}

function ComparisonResults({ rows }) {
  const maximum = Math.max(...rows.map(row => row.replacements))
  return (
    <div className="cpu-comparison-results">
      <ResultsTable caption="Page replacement comparison" columns={columns} rows={rows.map(row => ({
        ...row, hitRatio: row.hitRatio.toFixed(2) + '%', faultRatio: row.faultRatio.toFixed(2) + '%',
      }))} />
      <figure className="cpu-comparison-chart">
        <figcaption>Hits and faults across all references</figcaption>
        {rows.map(row => (
          <div className="mt-3" key={row.id}>
            <strong>{row.id}</strong>
            <PageDistribution metrics={row} />
          </div>
        ))}
      </figure>
      <figure className="cpu-comparison-chart">
        <figcaption>Actual replacements</figcaption>
        <ul className="cpu-chart-bars">
          {rows.map(row => (
            <li key={row.id}>
              <span>{row.id}</span>
              <span className="cpu-bar-track" aria-hidden="true">
                <span style={{ width: (maximum ? row.replacements / maximum * 100 : 0) + '%' }} />
              </span>
              <strong>{row.replacements}</strong>
            </li>
          ))}
        </ul>
      </figure>
      <div className="cpu-comparison-notes">
        <h3 className="font-semibold">On this workload</h3>
        <dl>
          <div><dt>Most hits and highest hit ratio</dt><dd>{leaders(rows, 'hits')}</dd></div>
          <div><dt>Fewest faults and lowest fault ratio</dt><dd>{leaders(rows, 'faults')}</dd></div>
          <div><dt>Fewest replacements</dt><dd>{leaders(rows, 'replacements')}</dd></div>
        </dl>
        <p className="card-copy">All runs use the same references and frame count. Each extra hit means one fewer fault.
          Empty-frame loads are the same across runs, so differences in faults also appear in replacements.</p>
        <p className="card-copy">Optimal gives the theoretical minimum faults for a known sequence.
          It needs future knowledge. FIFO and LRU depend on the request order and available frames.</p>
      </div>
    </div>
  )
}

export default function PageComparison({ references, frameCount, invalid, onCheck }) {
  const [names, setNames] = useState(pageReplacement.algorithms)
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')

  function toggle(name) {
    setRows(null)
    setError('')
    setNames(pageReplacement.algorithms.filter(item =>
      item === name ? !names.includes(item) : names.includes(item)))
  }

  function compare() {
    onCheck()
    if (invalid) {
      setError('Correct the highlighted configuration fields first.')
      return
    }
    try {
      setRows(comparePages(names, references, frameCount))
      setError('')
    } catch (err) {
      setError(err.message)
    }
  }

  return (
    <SimulationPanel title="Compare algorithms" description="Compare two or three strategies on the same input without changing playback.">
      <fieldset className="cpu-comparison-options">
        <legend>Algorithms to compare</legend>
        {pageReplacement.algorithms.map(name => (
          <label key={name}>
            <input type="checkbox" checked={names.includes(name)} onChange={() => toggle(name)} />
            {name}
          </label>
        ))}
      </fieldset>
      <Button onClick={compare}>Compare algorithms</Button>
      <p className="validation-status" role="status" data-invalid={Boolean(error)}>
        {error || (rows && 'Compared ' + rows.length + ' algorithms.')}
      </p>
      {rows && <ComparisonResults rows={rows} />}
    </SimulationPanel>
  )
}
