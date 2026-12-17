import { useState } from 'react'
import SaveSimulation from '../saved/SaveSimulation.jsx'
import Button from '../components/Button.jsx'
import Icon from '../components/Icon.jsx'
import { analyzeSafety } from '../algorithms/bankersAlgorithm.js'
import SafetyPlayback from '../components/simulation/SafetyPlayback.jsx'
import EmptyState from '../components/simulation/EmptyState.jsx'
import FormField from '../components/simulation/FormField.jsx'
import ResultsTable from '../components/simulation/ResultsTable.jsx'
import SimulationPanel from '../components/simulation/SimulationPanel.jsx'
import Workspace, { SimulatorHeader } from '../components/simulation/Workspace.jsx'
import { maxProcesses, resourceNames, resizeDeadlockInputs, validateDeadlockInputs } from '../algorithms/deadlockInputs.js'
import { deadlockAvoidance } from '../modules.js'

const initial = resizeDeadlockInputs({}, 3, 3)
const example = {
  processCount: 5,
  resourceCount: 3,
  allocation: [[0, 1, 0], [2, 0, 0], [3, 0, 2], [2, 1, 1], [0, 0, 2]],
  maximum: [[7, 5, 3], [3, 2, 2], [9, 0, 2], [2, 2, 2], [4, 3, 3]],
  available: [3, 3, 2],
}

const inventoryColumns = [
  { key: 'id', label: 'Resource' },
  { key: 'allocated', label: 'Allocated' },
  { key: 'available', label: 'Available' },
  { key: 'total', label: 'Total capacity' },
]

function CapacityCell({ row }) {
  if (row.total === null) return 'Unavailable'
  if (row.total === 0) return 0
  return (
    <>
      {row.total}
      <span className="inventory-bar" aria-hidden="true">
        <span style={{ width: row.allocated * 100 / row.total + '%' }} />
      </span>
    </>
  )
}

function ResourceMatrix({ name, description, rows, resources, errors, onEdit }) {
  return (
    <SimulationPanel title={name} description={description} actions={!onEdit && <span className="badge">Read-only</span>}>
      <div className={"simulation-table-scroll resource-matrix" + (onEdit ? "" : " resource-matrix-derived")} role="region" aria-label={name + ' matrix'} tabIndex={0}>
        <table>
          <caption className="sr-only">{name} by process and resource type</caption>
          <thead>
            <tr>
              <th scope="col">Process</th>
              {resources.map(id => <th key={id} scope="col">{id}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                <th scope="row">P{i}</th>
                {row.map((value, j) => (
                  <td key={j}>
                    {onEdit ? (
                      <FormField compact label={name + ' for process P' + i + ', resource ' + resources[j]}
                        error={errors[name.toLowerCase() + '-' + i + '-' + j]}>
                        <input required inputMode="numeric" value={value}
                          onChange={event => onEdit(i, j, event.target.value)} />
                      </FormField>
                    ) : value ?? 'Unavailable'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </SimulationPanel>
  )
}

export default function DeadlockAvoidance({ saved, restored }) {
  const [config, setConfig] = useState(restored ?? initial)
  const [runNumber, setRunNumber] = useState(0)
  const [result, setResult] = useState(null)
  const [checked, setChecked] = useState(false)
  const { processCount, resourceCount, allocation, maximum, available } = config
  const resources = resourceNames.slice(0, resourceCount)
  const validation = validateDeadlockInputs(config)
  const errors = checked ? validation.errors : {}

  function update(next) {
    setResult(null)
    setConfig(next)
  }

  function replace(next) {
    update(next)
    setChecked(false)
  }

  function edit(matrix, i, j, value) {
    const rows = config[matrix].map((row, index) =>
      index === i ? row.map((cell, column) => column === j ? value : cell) : row)
    update({ ...config, [matrix]: rows })
  }

  const inventory = validation.inventory.map(row => ({
    id: row.id,
    allocated: row.allocated ?? 'Unavailable',
    available: row.available ?? 'Unavailable',
    total: <CapacityCell row={row} />,
  }))

  return (
    <div className="simulator-page">
      <SimulatorHeader module={deadlockAvoidance} comparison={false}
        save={<SaveSimulation module="deadlock-avoidance" saved={saved} inputs={config} />}>
        Deadlock occurs when processes wait indefinitely for resources held by each other.
        Deadlock avoidance checks whether granting a request would leave a way for every process to finish.
      </SimulatorHeader>
      <Workspace layout="stacked" config={
        <form className="simulation-stack" noValidate onSubmit={event => {
          event.preventDefault()
          setChecked(true)
          setRunNumber(number => number + 1)
          setResult(validation.valid ? analyzeSafety(config) : null)
        }}>
          <SimulationPanel title="Banker's Algorithm">
            <p className="card-copy">A state is safe if there is a safe sequence, an order in which each process can
              meet its remaining demand, finish and release its resources for the next processes.
              An unsafe state means completion cannot be guaranteed. A deadlock may not have occurred.</p>
            <p className="card-copy">The model assumes a fixed number of processes and resource types with known maximum demands.
              Each type has interchangeable, reusable whole units. This safety check looks for a safe sequence.
              It neither grants resource requests nor detects existing deadlocks.</p>
          </SimulationPanel>
          <SimulationPanel title="Configuration"
            description="Enter whole quantities from 0 to 1,000,000 units. Reducing a count discards the removed entries. New entries start at zero.">
            <div className="simulation-fields simulation-fields-pair">
              <FormField label="Processes" helper="1 to 10 processes, starting at P0.">
                <select value={processCount} onChange={event => replace(resizeDeadlockInputs(config, Number(event.target.value), resourceCount))}>
                  {Array.from({ length: maxProcesses }, (_, i) => <option key={i}>{i + 1}</option>)}
                </select>
              </FormField>
              <FormField label="Resource types" helper="1 to 6 types, labelled A through F.">
                <select value={resourceCount} onChange={event => replace(resizeDeadlockInputs(config, processCount, Number(event.target.value)))}>
                  {resourceNames.map((id, i) => <option key={id}>{i + 1}</option>)}
                </select>
              </FormField>
            </div>
            <div className="simulation-actions mt-4">
              <Button className="button-secondary button-sm" onClick={() => replace(example)}>Load example</Button>
              <Button className="button-ghost button-sm" onClick={() => replace(initial)}>Reset inputs</Button>
            </div>
          </SimulationPanel>
          <ResourceMatrix name="Allocation" description="Units of each resource currently held by each process."
            rows={allocation} resources={resources} errors={errors} onEdit={(i, j, value) => edit('allocation', i, j, value)} />
          <ResourceMatrix name="Maximum" description="The most each process may require, including units already held. Each claim must be at least its allocation and within the total capacity of that type."
            rows={maximum} resources={resources} errors={errors} onEdit={(i, j, value) => edit('maximum', i, j, value)} />
          <ResourceMatrix name="Need" description="Remaining demand equals Maximum minus Allocation. These values update automatically."
            rows={validation.need} resources={resources} />
          <SimulationPanel title="Resource inventory" description="Total capacity equals allocated plus available units. Each bar shows allocated units in dark and available units in light.">
            <dl className="metric-strip mb-3">
              <div><dt>Processes</dt><dd>{processCount}</dd></div>
              <div><dt>Resource types</dt><dd>{resourceCount}</dd></div>
            </dl>
            <ResultsTable caption="Inventory by resource type" columns={inventoryColumns} rows={inventory} />
          </SimulationPanel>
          <SimulationPanel title="Available" description="Free units of each type, excluding those already allocated. Zero is allowed.">
            <div className="available-grid">
              {resources.map((id, j) => (
                <FormField key={id} label={'Available ' + id} error={errors['available-' + j]}>
                  <input required inputMode="numeric" value={available[j]} onChange={event => update({
                    ...config, available: available.map((value, index) => index === j ? event.target.value : value),
                  })} />
                </FormField>
              ))}
            </div>
          </SimulationPanel>
          <div className="run-bar">
            <Button className="button-secondary" onClick={() => setChecked(true)}>Check inputs</Button>
            <Button type="submit" className="button-accent run-button"><Icon name="play" size={16} />Run safety analysis</Button>
            <p className="validation-status" role="status" data-invalid={checked && !validation.valid}>
              {result ? 'Final result: ' + (result.safe ? 'Safe system state.' : 'Unsafe system state.') + ' See results below the inventory.'
                : checked && (validation.valid ? 'Configuration is valid and ready for safety analysis.'
                : 'Review the highlighted entries in Allocation, Maximum or Available.')}
            </p>
          </div>
        </form>
      }>
        {result ? <SafetyPlayback key={runNumber} result={result} /> : (
          <SimulationPanel title="Safety analysis results" variant="stage">
            <EmptyState module="deadlock-avoidance" message="Run safety analysis to inspect the completion order, evaluations and final resources." />
          </SimulationPanel>
        )}
      </Workspace>
    </div>
  )
}
