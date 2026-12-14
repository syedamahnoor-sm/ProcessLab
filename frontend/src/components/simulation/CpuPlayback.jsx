import { useEffect, useState } from 'react'
import GanttChart from './GanttChart.jsx'
import ReadyQueue from './ReadyQueue.jsx'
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
    return {
      ...process,
      remaining: snapshot.remainingBurstTimes[process.id],
      status: <span className="process-status" data-status={status}>{status}</span>,
    }
  })

  return (
    <>
      <SimulationPanel title="CPU timeline playback">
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
      </SimulationPanel>

      <SimulationPanel title="Ready queue">
        <ReadyQueue algorithm={result.algorithm} snapshot={snapshot} finished={finished} />
        <StepExplanation step={stepIndex + 1} playing={playing} explanation={snapshot.explanation} />
      </SimulationPanel>

      <SimulationPanel title="Process status">
        <ResultsTable columns={statusColumns} rows={statusRows} caption="Current process status" />
      </SimulationPanel>
    </>
  )
}
