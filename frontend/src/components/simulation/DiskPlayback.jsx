import { useEffect, useState } from 'react'
import { diskMetrics } from '../../algorithms/diskMetrics.js'
import DiskGraph from './DiskGraph.jsx'
import DiskResults from './DiskResults.jsx'
import DiskTrack from './DiskTrack.jsx'
import FormField from './FormField.jsx'
import MetricCard from './MetricCard.jsx'
import SimulationControls from './SimulationControls.jsx'
import SimulationPanel from './SimulationPanel.jsx'
import StepExplanation from './StepExplanation.jsx'

function eventLabel(row) {
  if (row.type === 'initial') return 'Initial head'
  if (row.type === 'service') return 'Service ' + row.requestId
  return row.type === 'boundary' ? 'Physical boundary' : 'Circular wrap'
}

export default function DiskPlayback({ result }) {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const last = result.snapshots.length - 1
  const snapshot = result.snapshots[step]
  const metrics = diskMetrics(result, snapshot)

  useEffect(() => {
    if (!playing || step === last) return
    const timer = window.setTimeout(() => {
      setStep(step + 1)
      if (step + 1 === last) setPlaying(false)
    }, 850 / speed)
    return () => window.clearTimeout(timer)
  }, [step, playing, speed, last])

  function navigate(index) {
    setPlaying(false)
    setStep(index)
  }

  const explanation = eventLabel(snapshot) + '. ' + snapshot.explanation +
    (step === last ? ' All requests are serviced. Movement stops here.' : '')
  const travel = snapshot.direction ?? 'stationary'
  const sweep = snapshot.sweep ? ' Sweep ' + snapshot.sweep + '.' : ''
  const details = snapshot.previous + ' to ' + snapshot.head + ' (' + travel + '). ' +
    metrics.distance + ' cylinders this event, ' + metrics.movement + ' total. ' + metrics.pending + ' pending.' + sweep

  return (
    <>
      <SimulationPanel title={result.algorithm + ' playback'} description={'Starting cylinder ' + result.initialHead}>
        <SimulationControls firstStep={0} currentStep={step} totalSteps={last}
          playing={playing} speed={speed} onSpeedChange={setSpeed}
          onPlay={() => {
            if (step === last) setStep(0)
            setPlaying(true)
          }}
          onPause={() => setPlaying(false)}
          onPrevious={() => navigate(step - 1)} onNext={() => navigate(step + 1)}
          onReset={() => navigate(0)} />
        <FormField label={'Jump to snapshot (' + result.snapshots.length + ' total)'}>
          <select id="disk-step" value={step} onChange={event => navigate(Number(event.target.value))}>
            {result.snapshots.map(row => <option key={row.step} value={row.step}>{row.step} / {eventLabel(row)} / {row.head}</option>)}
          </select>
        </FormField>
        <progress className="safety-progress" value={step} max={last} aria-label="Playback progress" />
        <StepExplanation step={step} playing={playing} explanation={explanation} details={details} />
        <div className="mt-4">
          <DiskTrack requests={result.requests} maximum={result.maximum} head={snapshot.head} snapshot={snapshot} />
        </div>
        <DiskGraph result={result} step={step} />
      </SimulationPanel>
      <SimulationPanel title="Current step" description="Movement in cylinders includes physical boundary and wrap travel. The current average divides that travel by requests serviced so far.">
        <dl className="simulation-metrics disk-counts">
          <MetricCard label="Current head" value={metrics.head} />
          <MetricCard label="Serviced / total" value={metrics.completed + ' / ' + metrics.total} />
          <MetricCard label="Pending" value={metrics.pending} />
          <MetricCard label="Completion" value={metrics.progress.toFixed(2)} unit="%" />
          <MetricCard label="Events completed" value={metrics.events} />
          <MetricCard label="Event distance" value={metrics.distance} />
          <MetricCard label="Cumulative movement" value={metrics.movement} />
          <MetricCard label="Extra boundary travel" value={metrics.boundary} />
          <MetricCard label="Circular wrap" value={metrics.wrap} />
          <MetricCard label="Average per service" value={metrics.average === null ? null : Number(metrics.average.toFixed(3))} />
        </dl>
        <h3 className="font-semibold">Servicing sequence so far</h3>
        <p className="disk-sequence mb-4">{snapshot.completed.map(id =>
          id + ' (' + result.requests.find(request => request.id === id).cylinder + ')').join(' \u2192 ') || 'No requests serviced yet.'}</p>
        <h3 className="font-semibold mb-2">Requests in original order</h3>
        <ol className="disk-queue disk-states">
          {result.requests.map(request => {
            const current = request.id === snapshot.requestId
            const serviced = snapshot.completed.includes(request.id)
            return (
              <li key={request.id} data-serviced={serviced} aria-current={current}>
                <strong>{request.id} &middot; {request.cylinder}</strong>
                <span>{current ? 'Serviced (current)' : serviced ? 'Serviced' : 'Pending'}</span>
              </li>
            )
          })}
        </ol>
      </SimulationPanel>
      <DiskResults result={result} step={step} onSelect={index => {
        navigate(index)
        document.getElementById('disk-step').focus()
      }} />
    </>
  )
}
