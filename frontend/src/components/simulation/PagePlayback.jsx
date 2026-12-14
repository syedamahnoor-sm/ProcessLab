import { useEffect, useState } from 'react'
import { pageMetrics } from '../../algorithms/pageMetrics.js'
import MetricCard from './MetricCard.jsx'
import PageFrameMatrix from './PageFrameMatrix.jsx'
import SimulationControls from './SimulationControls.jsx'
import SimulationPanel from './SimulationPanel.jsx'
import StepExplanation from './StepExplanation.jsx'

function action(state) {
  if (state.hit) return 'Hit. Contents unchanged.'
  if (!state.replaced) return 'Fault. Loaded into an empty frame without eviction.'
  return 'Fault. Replaced page ' + state.evicted + ' with page ' + state.page + '.'
}

function policyDetails(state, previous) {
  if (!state.step) return null
  if (state.nextUses) {
    const uses = state.nextUses.map((index, i) =>
      'Page ' + state.before[i] + ' ' + (index < 0 ? 'never again' : 'at #' + (index + 1)))
    const tie = state.nextUses.filter(index => index === -1).length > 1
    return 'Next use before eviction: ' + uses.join(', ') + '. ' +
      (tie ? 'The earliest frame breaks the tie. ' : '') + 'Knowing future requests makes Optimal a theoretical benchmark.'
  }
  const source = state.replaced ? previous : state
  const indices = source.loadedAt ?? source.lastAccess
  if (!indices) return null
  const records = indices.map((index, i) =>
    index === null ? null : 'Page ' + source.frames[i] + ' at #' + (index + 1))
  return (source.loadedAt ? 'Load references' : 'Last accesses') +
    (state.replaced ? ' before eviction: ' : ' after this request: ') + records.filter(Boolean).join(', ') + '.'
}

export default function PagePlayback({ result }) {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const last = result.snapshots.length - 1
  const state = result.snapshots[step]
  const m = pageMetrics(result, state)

  useEffect(() => {
    if (!playing || step === last) return
    const timer = window.setTimeout(() => {
      setStep(step + 1)
      if (step + 1 === last) setPlaying(false)
    }, 850 / speed)
    return () => window.clearTimeout(timer)
  }, [step, playing, speed, last])

  function select(index) {
    setPlaying(false)
    setStep(index)
  }

  const explanation = step === 0 ? state.explanation
    : result.algorithm + ' at reference ' + step + ', page ' + state.page + ', Frame ' + (state.frameIndex + 1) +
      '. ' + action(state) + ' ' + state.explanation

  return (
    <>
      <SimulationPanel title={result.algorithm + ' playback'}>
        <SimulationControls firstStep={0} currentStep={step} totalSteps={last} playing={playing}
          speed={speed} onSpeedChange={setSpeed} onPause={() => setPlaying(false)}
          onPlay={() => {
            if (step === last) setStep(0)
            setPlaying(true)
          }}
          onPrevious={() => select(step - 1)} onNext={() => select(step + 1)} onReset={() => select(0)} />
        <PageFrameMatrix snapshots={result.snapshots} step={step} onSelect={select} />
      </SimulationPanel>
      <SimulationPanel title="Current memory frames">
        <dl className="page-frames">
          {state.frames.map((page, i) => (
            <div key={i} data-active={state.frameIndex === i}>
              <dt>Frame {i + 1}</dt>
              <dd>{page === null ? 'Empty' : 'Page ' + page}</dd>
              {state.frameIndex === i && <dd className="field-help">{action(state)}</dd>}
            </div>
          ))}
        </dl>
        <StepExplanation step={step} playing={playing} explanation={explanation} details={policyDetails(state, result.snapshots[step - 1])} />
        <h3 className="font-semibold mt-4">Current step</h3>
        <p className="field-help mb-2">Ratios use only processed references.</p>
        <dl className="simulation-metrics page-current">
          <MetricCard label="Processed" value={m.processed} />
          <MetricCard label="Pending" value={m.pending} />
          <MetricCard label="Hits" value={m.hits} />
          <MetricCard label="Faults" value={m.faults} />
          <MetricCard label="Replacements" value={m.replacements} />
          <MetricCard label="Empty-frame loads" value={m.loads} />
          <MetricCard label="Hit ratio" value={m.hitRatio?.toFixed(2)} unit="%" />
          <MetricCard label="Fault ratio" value={m.faultRatio?.toFixed(2)} unit="%" />
        </dl>
      </SimulationPanel>
    </>
  )
}
