import { useEffect, useState } from 'react'
import { memoryMetrics } from '../../algorithms/memoryMetrics.js'
import MemoryVisualization from './MemoryVisualization.jsx'
import MetricCard from './MetricCard.jsx'
import ResultsTable from './ResultsTable.jsx'
import SimulationControls from './SimulationControls.jsx'
import SimulationPanel from './SimulationPanel.jsx'
import StepExplanation from './StepExplanation.jsx'

const columns = [
  { key: 'id', label: 'Process' },
  { key: 'size', label: 'Requested (KB)' },
  { key: 'status', label: 'Status' },
  { key: 'block', label: 'Block' },
]

export default function MemoryPlayback({ result }) {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const last = result.snapshots.length - 1
  const state = result.snapshots[step]
  const metrics = memoryMetrics(result, state)

  useEffect(() => {
    if (!playing || step === last) return
    const timer = window.setTimeout(() => {
      setStep(step + 1)
      if (step + 1 === last) setPlaying(false)
    }, 850 / speed)
    return () => window.clearTimeout(timer)
  }, [step, playing, speed, last])

  const rows = result.processes.map(process => {
    const block = state.blocks.find(item => item.processes.includes(process.id))
    const status = block ? 'Allocated' : state.pending.includes(process.id) ? 'Pending' : 'Unallocated'
    return {
      ...process, block: block?.id ?? 'None',
      status: <span className="process-status memory-status" data-status={status}>{status}</span>,
    }
  })

  const explanation = step === 0 ? state.explanation
    : state.processId + ' requested ' + state.requirement + ' KB. ' + state.explanation
  const details = state.success
    ? state.blockId + ' now has ' + state.after + ' KB free.'
    : metrics.free >= state.requirement
      ? 'Unallocated. The ' + metrics.free + ' KB free is spread across blocks. The largest contiguous region is only ' + metrics.largest + ' KB.'
      : 'Unallocated. Only ' + metrics.free + ' KB remains in total.'

  return (
    <>
      <SimulationPanel title="Memory playback" description={result.algorithm}>
        <SimulationControls firstStep={0} currentStep={step} totalSteps={last}
          playing={playing} speed={speed} onSpeedChange={setSpeed}
          onPlay={() => {
            if (step === last) setStep(0)
            setPlaying(true)
          }}
          onPause={() => setPlaying(false)}
          onPrevious={() => setStep(step - 1)}
          onNext={() => setStep(step + 1)}
          onReset={() => { setPlaying(false); setStep(0) }} />
        <StepExplanation step={step} playing={playing} explanation={explanation}
          details={step ? 'Examined ' + state.examined.join(', ') + '. ' + details : null} />
        <MemoryVisualization snapshot={state} processes={result.processes} />
        <h3 className="font-semibold mt-4 mb-2">Current step</h3>
        <dl className="simulation-metrics">
          <MetricCard label="Used" value={metrics.used} unit="KB" />
          <MetricCard label="Free" value={metrics.free} unit="KB" />
          <MetricCard label="Utilization" value={metrics.utilization.toFixed(2)} unit="%" />
          <MetricCard label="Allocated" value={metrics.allocated} />
          <MetricCard label="Unallocated" value={metrics.unallocated} />
          <MetricCard label="Pending" value={metrics.pending} />
        </dl>
      </SimulationPanel>
      <SimulationPanel title="Process queue" description="Pending requests are evaluated in the order shown.">
        <ResultsTable caption="Current memory request status" columns={columns} rows={rows} />
      </SimulationPanel>
    </>
  )
}
