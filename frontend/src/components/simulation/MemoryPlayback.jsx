import { useEffect, useState } from 'react'
import { memoryMetrics } from '../../algorithms/memoryMetrics.js'
import { colorAt } from './colors.js'
import MemoryVisualization from './MemoryVisualization.jsx'
import ResultsTable from './ResultsTable.jsx'
import SimulationControls from './SimulationControls.jsx'
import SimulationPanel from './SimulationPanel.jsx'
import StepExplanation from './StepExplanation.jsx'
import { ProcessChip } from './ReadyQueue.jsx'

const columns = [
  { key: 'label', label: 'Process' },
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

  const rows = result.processes.map((process, index) => {
    const block = state.blocks.find(item => item.processes.includes(process.id))
    const status = block ? 'Allocated' : state.pending.includes(process.id) ? 'Pending' : 'Unallocated'
    return {
      ...process, block: block?.id ?? 'None',
      label: <ProcessChip id={process.id} color={colorAt(index)} />,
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
      <SimulationPanel title="Memory playback" description={result.algorithm} variant="stage">
        <div className="memory-outcome" data-outcome={step === 0 ? 'start' : state.success ? 'ok' : 'bad'} aria-hidden="true">
          {step === 0 ? 'All blocks free' : state.success ? `${state.processId} → ${state.blockId}` : `${state.processId} unallocated`}
        </div>
        <MemoryVisualization snapshot={state} processes={result.processes} />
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
        <h3 className="kicker mt-4 mb-2">Current step</h3>
        <dl className="metric-strip">
          <div><dt>Used</dt><dd>{metrics.used} <small>KB</small></dd></div>
          <div><dt>Free</dt><dd>{metrics.free} <small>KB</small></dd></div>
          <div><dt>Utilization</dt><dd>{metrics.utilization.toFixed(2)} <small>%</small></dd></div>
          <div><dt>Allocated</dt><dd>{metrics.allocated}</dd></div>
          <div><dt>Unallocated</dt><dd>{metrics.unallocated}</dd></div>
          <div><dt>Pending</dt><dd>{metrics.pending}</dd></div>
        </dl>
      </SimulationPanel>
      <SimulationPanel title="Process queue" description="Pending requests are evaluated in the order shown.">
        <ResultsTable caption="Current memory request status" columns={columns} rows={rows} />
      </SimulationPanel>
    </>
  )
}
