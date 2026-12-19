import { useEffect, useState } from 'react'
import { pageMetrics } from '../../algorithms/pageMetrics.js'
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
      <SimulationPanel title={result.algorithm + ' playback'} variant="stage"
        description={result.snapshots.length - 1 + ' references · ' + state.frames.length + ' frames'}>
        <div className="page-current-frames">
          <div className="page-request" data-outcome={step === 0 ? 'start' : state.hit ? 'hit' : 'fault'}>
            <span className="kicker">{step === 0 ? 'Start' : 'Reference #' + step}</span>
            <strong className="num">{step === 0 ? '—' : state.page}</strong>
            <span className="page-request-result">{step === 0 ? 'Frames empty' : state.hit ? 'Hit' : state.replaced ? 'Fault · replaced ' + state.evicted : 'Fault · empty frame'}</span>
          </div>
          <section aria-labelledby="current-frames-heading" className="min-w-0">
            <h3 id="current-frames-heading" className="kicker">Current memory frames</h3>
            <dl className="page-frames">
              {state.frames.map((page, i) => (
                <div key={i + ':' + page} data-active={state.frameIndex === i}
                  data-outcome={state.frameIndex === i ? (state.hit ? 'hit' : 'fault') : undefined} data-empty={page === null}>
                  <dt>Frame {i + 1}</dt>
                  <dd className="num">{page === null ? 'Empty' : 'Page ' + page}</dd>
                  {state.frameIndex === i && <dd className="field-help">{action(state)}</dd>}
                </div>
              ))}
            </dl>
          </section>
        </div>
        <SimulationControls firstStep={0} currentStep={step} totalSteps={last} playing={playing}
          speed={speed} onSpeedChange={setSpeed} onPause={() => setPlaying(false)}
          onPlay={() => {
            if (step === last) setStep(0)
            setPlaying(true)
          }}
          onPrevious={() => select(step - 1)} onNext={() => select(step + 1)} onReset={() => select(0)} />
        <StepExplanation step={step} playing={playing} explanation={explanation} details={policyDetails(state, result.snapshots[step - 1])} />
        <PageFrameMatrix snapshots={result.snapshots} step={step} onSelect={select} />
        <h3 className="kicker mt-4 mb-1">Current step</h3>
        <p className="field-help mb-2">Ratios use only processed references.</p>
        <dl className="metric-strip page-current">
          <div><dt>Processed</dt><dd>{m.processed}</dd></div>
          <div><dt>Pending</dt><dd>{m.pending}</dd></div>
          <div><dt>Hits</dt><dd>{m.hits}</dd></div>
          <div><dt>Faults</dt><dd>{m.faults}</dd></div>
          <div><dt>Replacements</dt><dd>{m.replacements}</dd></div>
          <div><dt>Empty-frame loads</dt><dd>{m.loads}</dd></div>
          <div><dt>Hit ratio</dt><dd>{m.hitRatio == null ? 'Unavailable' : <>{m.hitRatio.toFixed(2)} <small>%</small></>}</dd></div>
          <div><dt>Fault ratio</dt><dd>{m.faultRatio == null ? 'Unavailable' : <>{m.faultRatio.toFixed(2)} <small>%</small></>}</dd></div>
        </dl>
      </SimulationPanel>
    </>
  )
}
