import { useRef, useState } from 'react'
import { nextRowNumber } from '../saved/configuration.js'
import SaveSimulation from '../saved/SaveSimulation.jsx'
import Button from '../components/Button.jsx'
import PageHeader from '../components/PageHeader.jsx'
import AlgorithmSelector from '../components/simulation/AlgorithmSelector.jsx'
import CpuComparison from '../components/simulation/CpuComparison.jsx'
import CpuPerformance from '../components/simulation/CpuPerformance.jsx'
import CpuPlayback from '../components/simulation/CpuPlayback.jsx'
import EmptyState from '../components/simulation/EmptyState.jsx'
import FormField from '../components/simulation/FormField.jsx'
import ResultsTable from '../components/simulation/ResultsTable.jsx'
import SimulationPanel from '../components/simulation/SimulationPanel.jsx'
import { calculateCpuMetrics, compareCpuAlgorithms } from '../algorithms/cpuMetrics.js'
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

export default function CpuScheduling({ saved, restored }) {
  const [algorithm, setAlgorithm] = useState(restored?.algorithm ?? cpuScheduling.algorithms[0])
  const [processes, setProcesses] = useState(restored?.processes ?? [blankProcess(1)])
  const [quantum, setQuantum] = useState(restored?.quantum ?? '')
  const [checked, setChecked] = useState(false)
  const [result, setResult] = useState(null)
  const [runError, setRunError] = useState('')
  const [runNumber, setRunNumber] = useState(0)
  const [selectedAlgorithms, setSelectedAlgorithms] = useState(cpuScheduling.algorithms)
  const [comparison, setComparison] = useState(null)
  const [comparisonError, setComparisonError] = useState('')
  const [comparisonChecked, setComparisonChecked] = useState(false)
  const nextId = useRef(2)
  const isRoundRobin = algorithm === 'Round Robin'
  const isPriority = algorithm === 'Priority Scheduling'
  const comparePriority = selectedAlgorithms.includes('Priority Scheduling')
  const compareRoundRobin = selectedAlgorithms.includes('Round Robin')
  const visibleFields = isPriority || comparePriority ? fields : fields.slice(0, 2)

  const duplicateIds = new Set(processes.map(({ id }) => id)).size !== processes.length
  const processError = processes.length === 0 ? 'Add at least one process.'
    : duplicateIds ? 'Process identifiers must be unique.' : ''
  const quantumError = integerError(quantum, 1)
  const invalidFields = (priority) => processes.some((process) =>
    (priority ? fields : fields.slice(0, 2)).some(({ key, minimum }) => integerError(process[key], minimum)))
  const invalid = Boolean(processError || (isRoundRobin && quantumError) || invalidFields(isPriority))

  function workload(includePriority) {
    return processes.map(({ id, arrival, burst, priority }) => ({
      id,
      arrivalTime: Number(arrival),
      burstTime: Number(burst),
      ...(includePriority ? { priority: Number(priority) } : {}),
    }))
  }

  function clearComparison() {
    setComparison(null)
    setComparisonError('')
  }

  function toggleAlgorithm(name) {
    clearComparison()
    setSelectedAlgorithms((current) => current.includes(name)
      ? current.filter((item) => item !== name)
      : cpuScheduling.algorithms.filter((item) => item === name || current.includes(item)))
  }

  function runComparison() {
    setComparisonChecked(true)
    clearComparison()
    if (selectedAlgorithms.length < 2) {
      setComparisonError('Select at least two algorithms.')
    } else if (processError || invalidFields(false)) {
      setComparisonError(processError || 'Correct the arrival and burst times in Process inputs.')
    } else if (compareRoundRobin && quantumError) {
      setComparisonError('Round Robin: enter a valid time quantum in Algorithm selection.')
    } else if (comparePriority && invalidFields(true)) {
      setComparisonError('Priority Scheduling: enter a valid priority for every process.')
    } else {
      try {
        setComparison(compareCpuAlgorithms(selectedAlgorithms, workload(comparePriority), Number(quantum)))
      } catch (error) {
        setComparisonError(error.message)
      }
    }
  }
  function clearResult() {
    setResult(null)
    setRunError('')
  }

  function addProcess() {
    clearComparison()
    clearResult()
    nextId.current = nextRowNumber(processes, 'P', nextId.current)
    const process = blankProcess(nextId.current++)
    setProcesses((current) => [...current, process])
  }

  function updateProcess(id, field, value) {
    if (field !== 'priority' || isPriority) clearResult()
    if (field !== 'priority' || comparePriority) clearComparison()
    setProcesses((current) => current.map((process) =>
      process.id === id ? { ...process, [field]: value } : process))
  }

  function loadExample() {
    clearComparison()
    clearResult()
    setProcesses([
      { id: 'P1', arrival: '0', burst: '5', priority: '2' },
      { id: 'P2', arrival: '1', burst: '3', priority: '1' },
      { id: 'P3', arrival: '3', burst: '4', priority: '3' },
    ])
    setQuantum('2')
    nextId.current = 4
    setChecked(false)
    setComparisonChecked(false)
  }

  function resetInputs() {
    clearComparison()
    clearResult()
    setAlgorithm(cpuScheduling.algorithms[0])
    setProcesses([blankProcess(1)])
    setQuantum('')
    nextId.current = 2
    setChecked(false)
    setComparisonChecked(false)
    setSelectedAlgorithms(cpuScheduling.algorithms)
  }

  function runSimulation(event) {
    event.preventDefault()
    setChecked(true)
    clearResult()
    if (invalid) return

    try {
      const schedule = cpuSchedulers[algorithm](workload(isPriority), Number(quantum))
      setResult({ ...schedule, metrics: calculateCpuMetrics(schedule) })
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
        <SaveSimulation module="cpu-scheduling" saved={saved} inputs={{ algorithm, processes, quantum }} />
      </div>

      <a className="text-link inline-block mb-4" href="#algorithm-comparison">Go to algorithm comparison</a>

      <form className="simulation-stack" onSubmit={runSimulation} noValidate>
        <SimulationPanel title="Algorithm selection">
          <div className="simulation-fields">
            <AlgorithmSelector options={cpuScheduling.algorithms} value={algorithm}
              onChange={(value) => { clearResult(); setAlgorithm(value) }} description={algorithmDescriptions[algorithm]} />
            {(isRoundRobin || compareRoundRobin) && (
              <FormField label="Time quantum" helper="CPU time units per Round Robin turn, shared with comparison."
                error={(checked && isRoundRobin) || (comparisonChecked && compareRoundRobin) ? quantumError : ''}>
                <input inputMode="numeric" required value={quantum}
                  onChange={(event) => {
                    if (isRoundRobin) clearResult()
                    if (compareRoundRobin) clearComparison()
                    setQuantum(event.target.value)
                  }} />
              </FormField>
            )}
          </div>
        </SimulationPanel>

        <SimulationPanel title="Process inputs"
          description="Enter arrival and burst times in CPU time units. Process identifiers are assigned automatically. For Priority Scheduling, smaller numbers mean higher priority.">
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
                            error={(checked && (key !== 'priority' || isPriority))
                              || (comparisonChecked && (key !== 'priority' || comparePriority))
                              ? integerError(process[key], minimum) : ''}>
                            <input inputMode="numeric" required value={process[key]}
                              onChange={(event) => updateProcess(process.id, key, event.target.value)} />
                          </FormField>
                        </td>
                      ))}
                      <td>
                        <Button className="button-secondary" aria-label={`Remove ${process.id}`}
                          onClick={() => {
                            clearResult()
                            clearComparison()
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
          {(checked || comparisonChecked) && processError && <p className="field-error">{processError}</p>}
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
              <summary>Calculated execution timeline</summary>
              <div className="simulation-stack mt-4">
                <SimulationPanel title="Execution timeline"
                  description={`${result.algorithm} completed in ${result.totalTime} elapsed time units.`}>
                  <ResultsTable columns={timelineColumns} caption="CPU execution timeline"
                    rows={result.timeline.map((segment) => ({ ...segment, id: segment.startTime }))} />
                </SimulationPanel>
              </div>
            </details>
          </>
        ) : (
          <SimulationPanel title="CPU timeline playback">
            <EmptyState message="Run a simulation to see the timeline, ready queue, and process status." />
          </SimulationPanel>
        )}
        <CpuPerformance metrics={result?.metrics} />
        <div id="algorithm-comparison" tabIndex={-1}>
          <SimulationPanel title="Compare algorithms"
            description="Run selected algorithms on the same process inputs. Round Robin uses the time quantum above. Priority Scheduling uses the priority in each process row.">
            <fieldset className="cpu-comparison-options">
              <legend>Algorithms to compare</legend>
              {cpuScheduling.algorithms.map((name) => (
                <label key={name}>
                  <input type="checkbox" checked={selectedAlgorithms.includes(name)}
                    onChange={() => toggleAlgorithm(name)} />
                  {name}
                </label>
              ))}
            </fieldset>
            <Button onClick={runComparison}>Compare algorithms</Button>
            <p role="status" className="validation-status" data-invalid={Boolean(comparisonError)}>
              {comparisonError || (comparison ? `Compared ${comparison.length} algorithms.` : '')}
            </p>
            {comparison ? <CpuComparison rows={comparison} /> : (
              <div className="mt-4"><EmptyState message="Select at least two algorithms to compare their performance." /></div>
            )}
          </SimulationPanel>
        </div>
      </div>
    </div>
  )
}
