import { useEffect, useState } from 'react'
import { colorMap } from './colors.js'
import GanttChart from './GanttChart.jsx'
import ReadyQueue, { ProcessChip } from './ReadyQueue.jsx'
import ResultsTable from './ResultsTable.jsx'
import SimulationControls from './SimulationControls.jsx'
import SimulationPanel from './SimulationPanel.jsx'
import StepExplanation from './StepExplanation.jsx'

const statusColumns = [
  { key: 'id', label: 'Process' },
  { key: 'arrivalTime', label: 'Arrival' },
  { key: 'burstTime', label: 'Burst' },
  { key: 'remaining', label: 'Remaining' },
  { key: 'status', label: 'Status' },
]

function statusFor(process, snapshot) {
  if (process.arrivalTime > snapshot.time) return 'Not arrived'
  if (snapshot.runningProcessId === process.id) return 'Running'
  if (snapshot.remainingBurstTimes[process.id] === 0) return 'Completed'
  return 'Ready'
}

export default function CpuPlayback({ result }) {
  const [stepIndex, setStepIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const lastIndex = result.steps.length - 1
  const snapshot = result.steps[stepIndex]
  const finished = stepIndex === lastIndex
  const colors = colorMap(result.processes)

  useEffect(() => {
    if (!playing || finished) return
    const timer = window.setTimeout(() => {
      const next = stepIndex + 1
      setStepIndex(next)
      if (next === lastIndex) setPlaying(false)
    }, 850 / speed)
    return () => window.clearTimeout(timer)
  }, [finished, lastIndex, playing, speed, stepIndex])

  const statusRows = result.processes.map((process) => {
    const status = statusFor(process, snapshot)
    const remaining = snapshot.remainingBurstTimes[process.id]
    return {
      ...process,
      id: process.id,
      label: <ProcessChip id={process.id} color={colors.get(process.id)} />,
      remaining: <span className="remaining-cell"><span className="meter" aria-hidden="true">
        <span style={{ width: remaining / process.burstTime * 100 + '%', background: colors.get(process.id) }} /></span>{remaining}</span>,
      status: <span className="process-status" data-status={status}>{status}</span>,
    }
  })

  return (
    <>
      <SimulationPanel title="CPU timeline playback" variant="stage"
        description={result.algorithm + ' · ' + result.processes.length + ' processes · ' + result.totalTime + ' time units'}>
        <GanttChart timeline={result.timeline} processes={result.processes}
          time={snapshot.time} totalTime={result.totalTime} />
        <SimulationControls currentStep={stepIndex + 1} totalSteps={result.steps.length}
          playing={playing} speed={speed} onSpeedChange={setSpeed}
          onPlay={() => {
            if (finished) setStepIndex(0)
            setPlaying(true)
          }}
          onPause={() => setPlaying(false)}
          onPrevious={() => setStepIndex(stepIndex - 1)}
          onNext={() => setStepIndex(stepIndex + 1)}
          onReset={() => {
            setPlaying(false)
            setStepIndex(0)
          }} />
        <div className="stage-split">
          <StepExplanation step={stepIndex + 1} playing={playing} explanation={snapshot.explanation} />
          <section className="stage-aside" aria-labelledby="ready-queue-heading">
            <h3 id="ready-queue-heading" className="kicker">Ready queue</h3>
            <ReadyQueue algorithm={result.algorithm} snapshot={snapshot} finished={finished} colors={colors} />
          </section>
        </div>
      </SimulationPanel>

      <SimulationPanel title="Process status">
        <ResultsTable columns={[{ key: 'label', label: 'Process' }, ...statusColumns.slice(1)]} rows={statusRows} caption="Current process status" />
      </SimulationPanel>
    </>
  )
}
