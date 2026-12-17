import { useId } from 'react'
import Button from '../Button.jsx'
import Icon from '../Icon.jsx'

const speeds = [0.5, 1, 2]

// Presentation of the shared playback transport. Timer logic stays in each playback component.
export default function SimulationControls({
  firstStep = 1, currentStep = 0, totalSteps = 0, playing = false, speed = 1, disabled = false,
  onPlay, onPause, onPrevious, onNext, onReset, onSpeedChange,
}) {
  const name = useId()
  const inactive = disabled || totalSteps === 0
  const atEnd = currentStep >= totalSteps
  const span = totalSteps - firstStep
  const progress = inactive ? 0 : span > 0 ? Math.min(100, Math.max(0, (currentStep - firstStep) / span * 100)) : 100
  const runState = inactive ? 'Idle' : playing ? 'Playing' : atEnd ? 'Complete' : currentStep <= firstStep ? 'Ready' : 'Paused'
  const playLabel = playing ? 'Pause' : atEnd && totalSteps ? 'Replay' : 'Play'

  return (
    <div className="simulation-controls transport" role="group" aria-label="Playback controls">
      <div className="transport-top">
        <span className="run-state" data-state={runState.toLowerCase()}>{runState}</span>
        <p className="step-status" aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
          {totalSteps ? `Step ${currentStep} of ${totalSteps}` : 'No steps available'}
        </p>
      </div>
      <div className="transport-progress" aria-hidden="true"><span style={{ width: progress + '%' }} /></div>
      <div className="transport-row">
        <div className="transport-buttons">
          <Button className="button-secondary icon-button" aria-label="Reset playback" title="Reset playback"
            disabled={inactive || !onReset} onClick={onReset}><Icon name="reset" /></Button>
          <Button className="button-secondary icon-button" aria-label="Previous step" title="Previous step"
            disabled={inactive || playing || currentStep <= firstStep || !onPrevious} onClick={onPrevious}><Icon name="previous" /></Button>
          <Button className="button-accent transport-play" aria-label={playLabel}
            disabled={inactive || (playing ? !onPause : !onPlay)} onClick={playing ? onPause : onPlay}>
            <Icon name={playing ? 'pause' : atEnd && totalSteps ? 'reset' : 'play'} />{playLabel}
          </Button>
          <Button className="button-secondary icon-button" aria-label="Next step" title="Next step"
            disabled={inactive || playing || atEnd || !onNext} onClick={onNext}><Icon name="next" /></Button>
        </div>
        <fieldset className="segmented speed-control" disabled={inactive || !onSpeedChange}>
          <legend className="sr-only">Playback speed</legend>
          <span className="speed-label" aria-hidden="true">Speed</span>
          <div className="segmented-options">
            {speeds.map(rate => (
              <label key={rate}>
                <input type="radio" name={name} value={rate} checked={speed === rate}
                  onChange={() => onSpeedChange(rate)} />
                {rate}&times;
              </label>
            ))}
          </div>
        </fieldset>
      </div>
    </div>
  )
}
