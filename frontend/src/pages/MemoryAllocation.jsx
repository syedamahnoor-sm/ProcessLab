import { useRef, useState } from 'react'
import { nextRowNumber } from '../saved/configuration.js'
import SaveSimulation from '../saved/SaveSimulation.jsx'
import Button from '../components/Button.jsx'
import PageHeader from '../components/PageHeader.jsx'
import AlgorithmSelector from '../components/simulation/AlgorithmSelector.jsx'
import EmptyState from '../components/simulation/EmptyState.jsx'
import FormField from '../components/simulation/FormField.jsx'
import MetricCard from '../components/simulation/MetricCard.jsx'
import MemoryPlayback from '../components/simulation/MemoryPlayback.jsx'
import MemoryPerformance from '../components/simulation/MemoryPerformance.jsx'
import MemoryComparison from '../components/simulation/MemoryComparison.jsx'
import SimulationPanel from '../components/simulation/SimulationPanel.jsx'
import ResultsTable from '../components/simulation/ResultsTable.jsx'
import { allocateMemory } from '../algorithms/memoryAllocation.js'
import { checkMemoryRows, maxRows } from '../algorithms/memoryInputs.js'
import { memoryAllocation } from '../modules.js'

const allocationColumns = [
  { key: 'id', label: 'Process' },
  { key: 'requirement', label: 'Requested (KB)' },
  { key: 'blockId', label: 'Block' },
  { key: 'status', label: 'Status' },
  { key: 'after', label: 'Remaining after (KB)' },
  { key: 'explanation', label: 'Decision' },
]

const blockColumns = [
  { key: 'id', label: 'Block' },
  { key: 'capacity', label: 'Capacity (KB)' },
  { key: 'processes', label: 'Allocated processes' },
  { key: 'used', label: 'Used (KB)' },
  { key: 'remaining', label: 'Remaining (KB)' },
]

const descriptions = {
  'First Fit': 'Select the first block with enough remaining capacity.',
  'Best Fit': 'Select the block with the smallest remaining capacity that fits the request.',
  'Worst Fit': 'Select the block with the largest remaining capacity that fits the request.',
}

function makeRows(prefix, sizes = ['']) {
  return sizes.map((size, index) => ({ id: prefix + (index + 1), size: String(size) }))
}

function MemoryInputs({ blocks = false, rows, setRows, onAdd, validation, checked }) {
  const name = blocks ? 'memory block' : 'process'
  const label = blocks ? 'Capacity' : 'Requirement'

  return (
    <SimulationPanel title={blocks ? 'Memory blocks' : 'Process requirements'}
      description={blocks ? 'First Fit checks blocks in the order shown.' : 'Processes request memory in the order shown.'}>
      <div className="grid gap-3">
        {rows.map(({ id, size }, index) => (
          <div className="flex flex-wrap items-start gap-2" key={id}>
            <div className="min-w-0 flex-[1_1_8rem]">
              <FormField label={id + ' ' + label + ' (KB)'} error={checked && validation.errors[index]}>
                <input required inputMode="numeric" value={size}
                  onChange={event => setRows(rows.map(row =>
                    row.id === id ? { ...row, size: event.target.value } : row))} />
              </FormField>
            </div>
            <Button className="button-secondary mt-6" aria-label={'Remove ' + id}
              onClick={() => setRows(rows.filter(row => row.id !== id))}>Remove</Button>
          </div>
        ))}
        {checked && validation.error && <p className="field-error">{validation.error}</p>}
        <Button className="button-secondary justify-self-start" disabled={rows.length >= maxRows}
          onClick={onAdd}>Add {name}</Button>
      </div>
    </SimulationPanel>
  )
}

export default function MemoryAllocation({ saved, restored }) {
  const [algorithm, setAlgorithm] = useState(restored?.algorithm ?? 'First Fit')
  const [blocks, updateBlocks] = useState(restored?.blocks ?? makeRows('B'))
  const [processes, updateProcesses] = useState(restored?.processes ?? makeRows('P'))
  const [result, setResult] = useState(null)
  const [runNumber, setRunNumber] = useState(0)
  const [workloadVersion, setWorkloadVersion] = useState(0)
  const [checked, setChecked] = useState(false)
  const nextBlock = useRef(2)
  const nextProcess = useRef(2)
  const capacity = checkMemoryRows(blocks)
  const requested = checkMemoryRows(processes)
  const invalid = capacity.total === null || requested.total === null

  function clearWorkloadResults() {
    setResult(null)
    setWorkloadVersion(version => version + 1)
  }

  function setBlocks(rows) {
    clearWorkloadResults()
    updateBlocks(rows)
  }

  function setProcesses(rows) {
    clearWorkloadResults()
    updateProcesses(rows)
  }

  function runSimulation(event) {
    event.preventDefault()
    setChecked(true)
    if (invalid) return
    setResult(allocateMemory(algorithm, blocks, processes))
    setRunNumber(number => number + 1)
  }

  function replaceInputs(example) {
    const newBlocks = example ? makeRows('B', [100, 500, 200, 300, 600]) : makeRows('B')
    const newProcesses = example ? makeRows('P', [212, 417, 112, 426]) : makeRows('P')
    if (!example) setAlgorithm('First Fit')
    clearWorkloadResults()
    updateBlocks(newBlocks)
    updateProcesses(newProcesses)
    nextBlock.current = newBlocks.length + 1
    nextProcess.current = newProcesses.length + 1
    setChecked(false)
  }

  return (
    <div className="max-w-[65rem]">
      <Button to="/dashboard" className="button-secondary">Back to workspace</Button>
      <div className="mt-6">
        <PageHeader title={memoryAllocation.title}>
          The operating system assigns memory to processes so they can store code and data.
          In this variable-sized model, later processes can use the space left in a block.
          A fixed partition holds only one process at a time.
        </PageHeader>
        <SaveSimulation module="memory-allocation" saved={saved} inputs={{ algorithm, blocks, processes }} />
      </div>
      <a className="text-link inline-block mb-4" href="#algorithm-comparison">Go to algorithm comparison</a>
      <form className="simulation-stack" noValidate onSubmit={runSimulation}>
        <SimulationPanel title="Configuration"
          description="Enter 1 to 50 blocks and 1 to 50 processes. Each size must be a whole number from 1 to 1,000,000 KB.">
          <AlgorithmSelector options={memoryAllocation.algorithms} value={algorithm}
            onChange={value => { setResult(null); setAlgorithm(value) }} description={descriptions[algorithm]} />
          <div className="simulation-actions mt-4">
            <Button className="button-secondary" onClick={() => replaceInputs(true)}>Load example</Button>
            <Button className="button-secondary" onClick={() => replaceInputs(false)}>Reset inputs</Button>
          </div>
          <p className="field-help mt-2">Reset restores First Fit with one blank block and one blank process.</p>
        </SimulationPanel>
        <div className="grid gap-5 lg:grid-cols-2">
          <MemoryInputs blocks rows={blocks} setRows={setBlocks} checked={checked} validation={capacity}
            onAdd={() => {
              nextBlock.current = nextRowNumber(blocks, 'B', nextBlock.current)
              setBlocks([...blocks, { id: 'B' + nextBlock.current++, size: '' }])
            }} />
          <MemoryInputs rows={processes} setRows={setProcesses} checked={checked} validation={requested}
            onAdd={() => {
              nextProcess.current = nextRowNumber(processes, 'P', nextProcess.current)
              setProcesses([...processes, { id: 'P' + nextProcess.current++, size: '' }])
            }} />
        </div>
        <SimulationPanel title="Input summary">
          <dl className="simulation-metrics">
            <MetricCard label="Memory blocks" value={blocks.length} />
            <MetricCard label="Processes" value={processes.length} />
            <MetricCard label="Total capacity" value={capacity.total?.toLocaleString('en-US')} unit="KB" />
            <MetricCard label="Total requested" value={requested.total?.toLocaleString('en-US')} unit="KB" />
          </dl>
          <div className="simulation-actions">
            <Button className="button-secondary" onClick={() => setChecked(true)}>Check inputs</Button>
            <Button type="submit">Run simulation</Button>
          </div>
          <p role="status" className="validation-status" data-invalid={checked && invalid}>
            {checked && (invalid ? 'Review the highlighted input errors.'
              : result ? result.algorithm + ' completed. Review the results below.' : 'Inputs are valid.')}
          </p>
        </SimulationPanel>
      </form>
      <div className="simulation-stack mt-5">
        {result ? <MemoryPlayback key={runNumber} result={result} /> : (
          <SimulationPanel title="Memory playback">
            <EmptyState message="Run a simulation to inspect memory blocks and follow each request." />
          </SimulationPanel>
        )}
        {result && <MemoryPerformance result={result} />}
        <SimulationPanel title="Final allocation results">
          <ResultsTable caption="Process allocation decisions" columns={allocationColumns}
            emptyMessage="Run a simulation to see each process decision."
            rows={result?.allocations.map(row => ({
              ...row, id: row.processId, blockId: row.blockId ?? 'None',
              status: row.success ? 'Allocated' : 'Unallocated', after: row.after ?? 'N/A',
            })) ?? []} />
        </SimulationPanel>
        <SimulationPanel title="Final memory blocks">
          <ResultsTable caption="Final memory block states" columns={blockColumns}
            emptyMessage="Run a simulation to see the space left in each block."
            rows={result?.finalBlocks.map(block => ({
              ...block, processes: block.processes.join(', ') || 'None',
            })) ?? []} />
        </SimulationPanel>
        <div id="algorithm-comparison" className="min-w-0" tabIndex={-1}>
          <MemoryComparison key={workloadVersion} blocks={blocks} processes={processes} onCheck={() => setChecked(true)} />
        </div>
      </div>
    </div>
  )
}
