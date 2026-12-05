import { useRef, useState } from 'react'
import Button from '../components/Button.jsx'
import PageHeader from '../components/PageHeader.jsx'
import AlgorithmSelector from '../components/simulation/AlgorithmSelector.jsx'
import CpuPlayback from '../components/simulation/CpuPlayback.jsx'
import EmptyState from '../components/simulation/EmptyState.jsx'
import FormField from '../components/simulation/FormField.jsx'
import ResultsTable from '../components/simulation/ResultsTable.jsx'
import SimulationPanel from '../components/simulation/SimulationPanel.jsx'
import { cpuSchedulers, schedulingLimits } from '../algorithms/cpuScheduling.js'
import { cpuScheduling } from '../modules.js'

const fields = [
  { key: 'arrival', label: 'Arrival time', minimum: 0 },
  { key: 'burst', label: 'Burst time', minimum: 1 },
  { key: 'priority', label: 'Priority', minimum: 0 },
]

const algorithmDescriptions = {
  FCFS: 'Processes run in arrival order.',
  SJF: 'The ready process with the shortest CPU burst runs next.',
  SRTF: 'The ready process with the shortest remaining time runs next.',
  'Round Robin': 'Ready processes take turns for up to one time quantum.',
  'Priority Scheduling': 'Smaller numbers mean higher priority. The chosen process runs to completion.',
}

const timelineColumns = [
  { key: 'processId', label: 'Process' },
  { key: 'startTime', label: 'Start' },
  { key: 'endTime', label: 'End' },
]

const completionColumns = [
  { key: 'id', label: 'Process' },
  { key: 'arrivalTime', label: 'Arrival' },
  { key: 'burstTime', label: 'Burst' },
  { key: 'firstExecutionTime', label: 'First execution' },
  { key: 'completionTime', label: 'Completion' },
]

function blankProcess(id) {
  return { id: `P${id}`, arrival: '', burst: '', priority: '' }
}

function integerError(value, minimum) {
  if (!value.trim()) return 'Required.'
  if (!/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < minimum) {
    return minimum === 0 ? 'Enter a whole number of 0 or more.' : 'Enter a whole number of 1 or more.'
  }
  if (Number(value) > schedulingLimits.time) return `Use a value of ${schedulingLimits.time} or less.`
  return ''
}

export default function CpuScheduling() {
  const [algorithm, setAlgorithm] = useState(cpuScheduling.algorithms[0])
  const [processes, setProcesses] = useState([blankProcess(1)])
  const [quantum, setQuantum] = useState('')
  const [checked, setChecked] = useState(false)
  const [result, setResult] = useState(null)
  const [runError, setRunError] = useState('')
  const [runNumber, setRunNumber] = useState(0)
  const nextId = useRef(2)
  const isRoundRobin = algorithm === 'Round Robin'
  const visibleFields = algorithm === 'Priority Scheduling' ? fields : fields.slice(0, 2)

  const duplicateIds = new Set(processes.map(({ id }) => id)).size !== processes.length
  const processError = processes.length === 0 ? 'Add at least one process.'
    : duplicateIds ? 'Process identifiers must be unique.' : ''
  const quantumError = isRoundRobin ? integerError(quantum, 1) : ''
  const invalidRows = processes.some((process) =>
    visibleFields.some(({ key, minimum }) => integerError(process[key], minimum)))
  const invalid = Boolean(processError || quantumError || invalidRows)

  function clearResult() {
    setResult(null)
    setRunError('')
  }

  function addProcess() {
    clearResult()
    const process = blankProcess(nextId.current++)
    setProcesses((current) => [...current, process])
  }

  function updateProcess(id, field, value) {
    clearResult()
    setProcesses((current) => current.map((process) =>
      process.id === id ? { ...process, [field]: value } : process))
  }

  function loadExample() {
    clearResult()
    setProcesses([
      { id: 'P1', arrival: '0', burst: '5', priority: '2' },
      { id: 'P2', arrival: '1', burst: '3', priority: '1' },
      { id: 'P3', arrival: '3', burst: '4', priority: '3' },
    ])
    setQuantum('2')
    nextId.current = 4
    setChecked(false)
  }

  function resetInputs() {
    clearResult()
    setAlgorithm(cpuScheduling.algorithms[0])
    setProcesses([blankProcess(1)])
    setQuantum('')
    nextId.current = 2
    setChecked(false)
  }

  function runSimulation(event) {
    event.preventDefault()
    setChecked(true)
    clearResult()
    if (invalid) return

    const inputs = processes.map(({ id, arrival, burst, priority }) => ({
      id,
      arrivalTime: Number(arrival),
      burstTime: Number(burst),
      ...(algorithm === 'Priority Scheduling' ? { priority: Number(priority) } : {}),
    }))

    try {
      setResult(cpuSchedulers[algorithm](inputs, Number(quantum)))
      setRunNumber((number) => number + 1)
    } catch (error) {
      setRunError(error.message)
    }
  }

  return (
    <div className="cpu-workspace">
      <Button to="/dashboard" className="button-secondary">Back to workspace</Button>
      <div className="mt-6">
        <PageHeader title={cpuScheduling.title}>{cpuScheduling.description}</PageHeader>
      </div>

      <form className="simulation-stack" onSubmit={runSimulation} noValidate>
        <SimulationPanel title="Algorithm selection">
          <div className="simulation-fields">
            <AlgorithmSelector options={cpuScheduling.algorithms} value={algorithm}
              onChange={(value) => { clearResult(); setAlgorithm(value) }} description={algorithmDescriptions[algorithm]} />
            {isRoundRobin && (
              <FormField label="Time quantum" helper="CPU time units per turn."
                error={checked ? quantumError : ''}>
                <input inputMode="numeric" required value={quantum}
                  onChange={(event) => { clearResult(); setQuantum(event.target.value) }} />
              </FormField>
            )}
          </div>
        </SimulationPanel>

        <SimulationPanel title="Process inputs"
          description="Enter arrival and burst times in CPU time units. Process identifiers are assigned automatically.">
          {processes.length > 0 ? (
            <div className="simulation-table-scroll" role="region" aria-label="Process inputs" tabIndex={0}>
              <table className="process-input-table">
                <caption className="sr-only">Editable CPU process inputs</caption>
                <thead>
                  <tr>
                    <th scope="col">Process</th>
                    {visibleFields.map(({ key, label }) => <th scope="col" key={key}>{label}</th>)}
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {processes.map((process) => (
                    <tr key={process.id}>
                      <th scope="row">{process.id}</th>
                      {visibleFields.map(({ key, label, minimum }) => (
                        <td key={key}>
                          <FormField label={`${label} for ${process.id}`} compact
                            error={checked ? integerError(process[key], minimum) : ''}>
                            <input inputMode="numeric" required value={process[key]}
                              onChange={(event) => updateProcess(process.id, key, event.target.value)} />
                          </FormField>
                        </td>
                      ))}
                      <td>
                        <Button className="button-secondary" aria-label={`Remove ${process.id}`}
                          onClick={() => {
                            clearResult()
                            setProcesses((current) => current.filter(({ id }) => id !== process.id))
                          }}>
                          Remove
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <EmptyState message="No processes configured." />}
          {checked && processError && <p className="field-error">{processError}</p>}
          <div className="simulation-actions mt-4">
            <Button className="button-secondary" disabled={processes.length >= schedulingLimits.processes} onClick={addProcess}>Add process</Button>
            <Button className="button-secondary" onClick={loadExample}>Load example</Button>
            <Button className="button-secondary" onClick={resetInputs}>Reset inputs</Button>
            <Button className="button-secondary" onClick={() => setChecked(true)}>Check inputs</Button>
            <Button type="submit">Run simulation</Button>
          </div>
          <p role="status" className="validation-status" data-invalid={checked && (invalid || Boolean(runError))}>
            {checked && (invalid ? 'Review the highlighted input errors.'
              : runError || (result ? 'Schedule calculated. Use the playback controls to explore each event.' : 'Inputs are valid.'))}
          </p>
        </SimulationPanel>
      </form>

      <div className="simulation-stack mt-5">
        {result ? (
          <>
            <CpuPlayback key={runNumber} result={result} />
            <details className="simulation-details">
              <summary>Calculated execution and completion tables</summary>
              <div className="simulation-stack mt-4">
                <SimulationPanel title="Execution timeline"
                  description={`${result.algorithm} completed in ${result.totalTime} elapsed time units.`}>
                  <ResultsTable columns={timelineColumns} caption="CPU execution timeline"
                    rows={result.timeline.map((segment) => ({ ...segment, id: segment.startTime }))} />
                </SimulationPanel>
                <SimulationPanel title="Process completion">
                  <ResultsTable columns={completionColumns} rows={result.completion} caption="CPU process completion times" />
                </SimulationPanel>
              </div>
            </details>
          </>
        ) : (
          <SimulationPanel title="CPU timeline playback">
            <EmptyState message="Run a simulation to see the timeline, ready queue, and process status." />
          </SimulationPanel>
        )}
      </div>
    </div>
  )
}
