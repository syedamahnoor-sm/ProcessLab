import { useState } from 'react'
import { compareDisks, lowestMovement } from '../../algorithms/diskMetrics.js'
import { diskScheduling } from '../../modules.js'
import Button from '../Button.jsx'
import ComparisonBars from './ComparisonBars.jsx'
import ResultsTable from './ResultsTable.jsx'
import Icon from '../Icon.jsx'
import SimulationPanel from './SimulationPanel.jsx'

const columns = [
  { key: 'id', label: 'Algorithm' },
  { key: 'total', label: 'Total travel' },
  { key: 'average', label: 'Average per request' },
  { key: 'head', label: 'Final head' },
  { key: 'events', label: 'Events' },
  { key: 'boundary', label: 'Extra boundary travel' },
  { key: 'wrap', label: 'Wrap distance' },
]

function MovementChart({ rows, field, title }) {
  const leaders = lowestMovement(rows, field)
  return (
    <ComparisonBars rows={rows} value={row => row[field]} format={value => Number(value.toFixed(3))}
      leaders={leaders} leaderLabel="Lowest" caption={title}>
      <p className="field-help">Lowest{leaders.length > 1 && ' (tie)'} &middot; <strong>{leaders.join(', ')}</strong></p>
    </ComparisonBars>
  )
}

export default function DiskComparison({ config, onCheck }) {
  const [names, setNames] = useState(diskScheduling.algorithms)
  const [rows, setRows] = useState(null)
  const [error, setError] = useState('')

  function toggle(name) {
    setRows(null)
    setError('')
    setNames(diskScheduling.algorithms.filter(item => item === name ? !names.includes(item) : names.includes(item)))
  }

  function compare() {
    onCheck()
    try {
      setRows(compareDisks(names, config))
      setError('')
    } catch (err) {
      setRows(null)
      setError(err.message)
    }
  }

  return (
    <SimulationPanel title="Compare algorithms"
      description={'Use the same queue, head and range. SCAN, C-SCAN and LOOK start ' + config.direction + '. FCFS and SSTF ignore direction.'}>
      <fieldset className="check-chips cpu-comparison-options">
        <legend className="field-label">Choose two to five algorithms</legend>
        {diskScheduling.algorithms.map(name => (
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
      {rows && (
        <div className="cpu-comparison-results">
          <ResultsTable caption="Disk comparison in cylinders" columns={columns}
            rows={rows.map(row => ({ ...row, average: Number(row.average.toFixed(3)) }))} />
          <div className="compare-pair">
            <MovementChart rows={rows} field="total" title="Total movement in cylinders" />
            <MovementChart rows={rows} field="average" title="Average cylinders per request" />
          </div>
          <p className="card-copy">Less travel is preferable for this workload. Both measures rank the same way because every run serves the same number of requests. A different queue or direction can change the ranking.</p>
        </div>
      )}
    </SimulationPanel>
  )
}
