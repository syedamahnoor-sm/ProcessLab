import { useEffect, useState } from 'react'
import { deadlockMetrics, processStatus, workSegments } from '../../algorithms/deadlockMetrics.js'
import FormField from './FormField.jsx'
import SafetyResults from './SafetyResults.jsx'
import SimulationControls from './SimulationControls.jsx'
import SimulationPanel from './SimulationPanel.jsx'
import StepExplanation from './StepExplanation.jsx'

function vector(values) {
  return '[' + values.join(', ') + ']'
}

function stepLabel(row) {
  if (row.type === 'initial') return 'Initialization'
  if (row.type === 'final') return row.safe ? 'Safe termination' : 'Unsafe termination'
  return 'Pass ' + row.pass + ' / ' + row.processId + (row.eligible ? ' eligible' : ' deferred')
}

function ProcessState({ result, snapshot }) {
  const label = snapshot.type !== 'final' ? 'Completion sequence so far'
    : snapshot.safe ? 'Complete safe sequence' : 'Partial completion sequence'
  return (
    <>
      <h3 className="kicker mt-4">Finish by process</h3>
      <ul className="finish-grid">
        {result.processIds.map((id, i) => {
          const current = id === snapshot.processId
          const status = processStatus(result, snapshot, i)
          return (
            <li key={id} aria-current={current} data-finished={snapshot.finish[i]} data-status={status.toLowerCase()}
              data-eligible={current ? String(snapshot.eligible) : undefined}>
              <strong className="num">{id}{current && ' (current)'}</strong>
              <p className="num">Finish {String(snapshot.finish[i])}</p>
              <span className="finish-status">{status}</span>
            </li>
          )
        })}
      </ul>
      <h3 className="kicker">{label}</h3>
      <ol className="sequence-line" aria-label={label}>
        {snapshot.completionSequence.length
          ? snapshot.completionSequence.map(id => <li key={id}>{id}</li>)
          : <li className="sequence-empty">No processes completed</li>}
      </ol>
    </>
  )
}

function WorkState({ result, snapshot }) {
  const evaluating = snapshot.type === 'evaluation'
  return (
    <SimulationPanel title={evaluating ? snapshot.processId + ' need and resource release' : 'Resource state'}
      description="For each type, the bar shows previous Work, released units and units still held, in that order.">
      {evaluating && (snapshot.eligible ? (
        <>
          <p className="kicker">Work before + released Allocation = Work after</p>
          <p className="work-equation num">{vector(snapshot.workBefore)} + {vector(snapshot.released)} = {vector(snapshot.workAfter)}</p>
          <p className="field-help">The process hypothetically borrows and returns its Need. Only its original Allocation increases Work.</p>
        </>
      ) : <p>No resources released. Work and Finish stay unchanged. This process may qualify in a later pass.</p>)}
      <p className="work-legend field-help" aria-hidden="true"><span>Previous Work</span><span>Released</span><span>Still held</span></p>
      <ul className="work-grid">
        {workSegments(result, snapshot).map((row, j) => {
          const gap = snapshot.shortfalls.find(item => item.resource === row.id)
          return (
            <li key={row.id} data-gap={evaluating ? Boolean(gap) : undefined}>
              <strong>{row.id} &middot; Capacity {row.total}</strong>
              {evaluating && (
                <p>Need {snapshot.need[j]} {gap ? '>' : '\u2264'} Work {row.before}
                  <br /><strong>{gap ? 'Insufficient by ' + gap.shortfall : 'Sufficient'}</strong>
                </p>
              )}
              <div className="work-bar" aria-hidden="true">
                {row.widths.map((width, index) => <span key={index} style={{ width: width + '%' }} />)}
              </div>
              <p>Before {row.before} &middot; Released {row.released} &middot; Held {row.held}</p>
              <strong>Work after {row.after}</strong>
            </li>
          )
        })}
      </ul>
    </SimulationPanel>
  )
}

export default function SafetyPlayback({ result }) {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const last = result.snapshots.length - 1
  const snapshot = result.snapshots[step]
  const metrics = deadlockMetrics(result, snapshot)

  useEffect(() => {
    if (!playing || step === last) return
    const timer = window.setTimeout(() => {
      setStep(step + 1)
      if (step + 1 === last) setPlaying(false)
    }, 850 / speed)
    return () => window.clearTimeout(timer)
  }, [playing, speed, step, last])

  function navigate(index) {
    setPlaying(false)
    setStep(index)
  }

  const evaluation = snapshot.type === 'evaluation'
    ? 'Evaluation ' + snapshot.evaluation + '. ' : ''
  return (
    <>
      <SimulationPanel title="Safety playback" variant="stage" description="Inspect hypothetical completions. Every remaining need must fit within Work.">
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
          <select id="safety-step" value={step} onChange={event => navigate(Number(event.target.value))}>
            {result.snapshots.map(row => <option key={row.step} value={row.step}>{row.step} / {stepLabel(row)}</option>)}
          </select>
        </FormField>
        <progress className="safety-progress" value={step} max={last} aria-label="Playback progress" />
        <StepExplanation step={step} playing={playing}
          explanation={evaluation + stepLabel(snapshot) + '. ' + snapshot.explanation}
          details={snapshot.safe === false ? 'Every unfinished process still needs more than Work provides for at least one resource.' : null} />
        <ProcessState result={result} snapshot={snapshot} />
        <dl className="metric-strip safety-counts">
          <div><dt>Completed / total</dt><dd>{metrics.completed + ' / ' + metrics.total}</dd></div>
          <div><dt>Unfinished</dt><dd>{metrics.unfinished}</dd></div>
          <div><dt>Completion progress</dt><dd>{metrics.progress.toFixed(2)} <small>%</small></dd></div>
          <div><dt>Pass</dt><dd>{metrics.pass || 'Before first pass'}</dd></div>
          <div><dt>Evaluations so far</dt><dd>{metrics.evaluations}</dd></div>
          <div><dt>Successful / deferred</dt><dd>{metrics.successful + ' / ' + metrics.deferred}</dd></div>
        </dl>
      </SimulationPanel>
      <WorkState result={result} snapshot={snapshot} />
      <SafetyResults result={result} step={step} onSelect={index => {
        navigate(index)
        document.getElementById('safety-step').focus()
      }} />
    </>
  )
}
