import { useId, useState } from 'react'
import { cpuSchedulers } from '../algorithms/cpuScheduling.js'
import { calculateCpuMetrics } from '../algorithms/cpuMetrics.js'
import { colorMap, idleColor } from './simulation/colors.js'

// The same three processes as the CPU simulator's "Load example" button.
const workload = [
  { id: 'P1', arrivalTime: 0, burstTime: 5, priority: 2 },
  { id: 'P2', arrivalTime: 1, burstTime: 3, priority: 1 },
  { id: 'P3', arrivalTime: 3, burstTime: 4, priority: 3 },
]
const quantum = 2
const algorithms = ['FCFS', 'SJF', 'SRTF', 'Round Robin']

// Runs the real scheduler and metric code, so the preview always matches the simulator.
function schedule(name) {
  const result = cpuSchedulers[name](workload, quantum)
  return { result, metrics: calculateCpuMetrics(result) }
}

export default function LandingPreview() {
  const [algorithm, setAlgorithm] = useState(algorithms[0])
  const name = useId()
  const { result, metrics } = schedule(algorithm)
  const colors = colorMap(workload)
  const ticks = Array.from({ length: result.totalTime + 1 }, (_, i) => i)

  return (
    <figure className="preview">
      <div className="preview-bar" aria-hidden="true">
        <span /><span /><span />
        <small>cpu-scheduling · example workload</small>
      </div>
      <fieldset className="preview-tabs">
        <legend className="sr-only">Scheduling algorithm for the preview</legend>
        {algorithms.map(item => (
          <label key={item}>
            <input type="radio" name={name} value={item} checked={algorithm === item}
              onChange={() => setAlgorithm(item)} />
            <span>{item === 'Round Robin' ? 'RR q=2' : item}</span>
          </label>
        ))}
      </fieldset>
      <div className="preview-gantt" role="img"
        aria-label={algorithm + ' schedule: ' + result.timeline.map(s => s.processId + ' from ' + s.startTime + ' to ' + s.endTime).join(', ')}>
        <div className="preview-track">
          {result.timeline.map(segment => (
            <span key={segment.startTime}
              style={{ flexGrow: segment.endTime - segment.startTime, '--c': segment.processId === 'IDLE' ? idleColor : colors.get(segment.processId) }}>
              {segment.processId}
            </span>
          ))}
        </div>
        <div className="preview-axis" aria-hidden="true">
          {ticks.map(tick => <span key={tick}>{tick}</span>)}
        </div>
      </div>
      <dl className="preview-metrics">
        <div><dt>Avg waiting</dt><dd>{metrics.averageWaiting.toFixed(2)}</dd></div>
        <div><dt>Avg turnaround</dt><dd>{metrics.averageTurnaround.toFixed(2)}</dd></div>
        <div><dt>Avg response</dt><dd>{metrics.averageResponse.toFixed(2)}</dd></div>
      </dl>
      <figcaption>
        Computed live by the simulator's own scheduling code for P1 (arrives 0, burst 5), P2 (1, 3) and P3 (3, 4).
      </figcaption>
    </figure>
  )
}
