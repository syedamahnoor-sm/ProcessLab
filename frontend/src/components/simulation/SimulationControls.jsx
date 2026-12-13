import Button from '../Button.jsx'
import FormField from './FormField.jsx'

export default function SimulationControls({
  firstStep = 1, currentStep = 0, totalSteps = 0, playing = false, speed = 1, disabled = false,
  onPlay, onPause, onPrevious, onNext, onReset, onSpeedChange,
}) {
  const inactive = disabled || totalSteps === 0
  const atEnd = currentStep >= totalSteps

  return (
    <div className="simulation-controls">
      <p className="step-status" aria-live={playing ? 'off' : 'polite'} aria-atomic="true">{totalSteps ? `Step ${currentStep} of ${totalSteps}` : 'No steps available'}</p>
      <div className="simulation-actions">
        <Button disabled={inactive || playing || !onPlay} onClick={onPlay}>{atEnd && totalSteps ? 'Replay' : 'Play'}</Button>
        <Button className="button-secondary" disabled={inactive || !playing || !onPause} onClick={onPause}>Pause</Button>
        <Button className="button-secondary" disabled={inactive || playing || currentStep <= firstStep || !onPrevious} onClick={onPrevious}>Previous step</Button>
        <Button className="button-secondary" disabled={inactive || playing || atEnd || !onNext} onClick={onNext}>Next step</Button>
        <Button className="button-secondary" disabled={inactive || !onReset} onClick={onReset}>Reset playback</Button>
      </div>
      <FormField label="Playback speed">
        <select value={speed} disabled={inactive || !onSpeedChange} onChange={(event) => onSpeedChange(Number(event.target.value))}>
          {[0.5, 1, 2].map((rate) => <option key={rate} value={rate}>{rate}&times;</option>)}
        </select>
      </FormField>
    </div>
  )
}
