import { useEffect, useState } from 'react'
import { diskMetrics } from '../../algorithms/diskMetrics.js'
import DiskGraph from './DiskGraph.jsx'
import DiskResults from './DiskResults.jsx'
import DiskTrack from './DiskTrack.jsx'
import FormField from './FormField.jsx'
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
      <SimulationPanel title={result.algorithm + ' playback'} variant="stage" description={'Starting cylinder ' + result.initialHead}>
        <DiskTrack requests={result.requests} maximum={result.maximum} head={snapshot.head} snapshot={snapshot} />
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

        <DiskGraph result={result} step={step} />
      </SimulationPanel>
      <SimulationPanel title="Current step" description="Movement in cylinders includes physical boundary and wrap travel. The current average divides that travel by requests serviced so far.">
        <dl className="metric-strip disk-counts">
          <div><dt>Current head</dt><dd>{metrics.head}</dd></div>
          <div><dt>Serviced / total</dt><dd>{metrics.completed + ' / ' + metrics.total}</dd></div>
          <div><dt>Pending</dt><dd>{metrics.pending}</dd></div>
          <div><dt>Completion</dt><dd>{metrics.progress.toFixed(2)} <small>%</small></dd></div>
          <div><dt>Events completed</dt><dd>{metrics.events}</dd></div>
          <div><dt>Event distance</dt><dd>{metrics.distance}</dd></div>
          <div><dt>Cumulative movement</dt><dd>{metrics.movement}</dd></div>
          <div><dt>Extra boundary travel</dt><dd>{metrics.boundary}</dd></div>
          <div><dt>Circular wrap</dt><dd>{metrics.wrap}</dd></div>
          <div><dt>Average per service</dt><dd>{metrics.average === null ? 'Unavailable' : Number(metrics.average.toFixed(3))}</dd></div>
        </dl>
        <h3 className="kicker mt-4">Servicing sequence so far</h3>
        <ol className="sequence-line disk-sequence" aria-label="Servicing sequence so far">{snapshot.completed.length
          ? snapshot.completed.map(id => <li key={id}>{id} <small>({result.requests.find(request => request.id === id).cylinder})</small></li>)
          : <li className="sequence-empty">No requests serviced yet.</li>}</ol>
        <h3 className="kicker mb-2">Requests in original order</h3>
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
