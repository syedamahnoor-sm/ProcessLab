import { useState } from 'react'
import { comparePages, pageLeaders } from '../../algorithms/pageMetrics.js'
import { pageReplacement } from '../../modules.js'
import Button from '../Button.jsx'
import ComparisonBars, { Leaders } from './ComparisonBars.jsx'
import ResultsTable from './ResultsTable.jsx'
import Icon from '../Icon.jsx'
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
      <figure className="compare-chart">
        <figcaption>Hits and faults across all references</figcaption>
        {rows.map(row => (
          <div className="page-compare-row" key={row.id}>
            <strong>{row.id}</strong>
            <PageDistribution metrics={row} />
          </div>
        ))}
      </figure>
      <ComparisonBars rows={rows} value={row => row.replacements} maximum={maximum} leaders={pageLeaders(rows, 'replacements')}
        leaderLabel="Fewest" caption="Actual replacements" />
      <Leaders title="On this workload" items={[
        { label: 'Most hits and highest hit ratio', value: leaders(rows, 'hits') },
        { label: 'Fewest faults and lowest fault ratio', value: leaders(rows, 'faults') },
        { label: 'Fewest replacements', value: leaders(rows, 'replacements') },
      ]}>
        <p className="card-copy">All runs use the same references and frame count. Each extra hit means one fewer fault.
          Empty-frame loads are the same across runs, so differences in faults also appear in replacements.</p>
        <p className="card-copy">Optimal gives the theoretical minimum faults for a known sequence.
          It needs future knowledge. FIFO and LRU depend on the request order and available frames.</p>
      </Leaders>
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
      <fieldset className="check-chips cpu-comparison-options">
        <legend className="field-label">Algorithms to compare</legend>
        {pageReplacement.algorithms.map(name => (
          <label key={name}>
            <input type="checkbox" checked={names.includes(name)} onChange={() => toggle(name)} />
            {name}
          </label>
        ))}
      </fieldset>
      <div className="run-bar run-bar-inline">
        <Button onClick={compare}><Icon name="compare" size={16} />Compare algorithms</Button>
        <p className="validation-status" role="status" data-invalid={Boolean(error)}>
          {error || (rows && 'Compared ' + rows.length + ' algorithms.')}
        </p>
      </div>
      {rows && <ComparisonResults rows={rows} />}
    </SimulationPanel>
  )
}
