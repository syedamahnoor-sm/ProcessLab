export default function StepExplanation({ step, explanation, details, playing = false }) {
  return (
    <div className="step-explanation">
      <h3>{step == null ? 'Step explanation' : `Step ${step}`}</h3>
      <p aria-live={playing ? 'off' : 'polite'} aria-atomic="true">{explanation}</p>
      {details && <p className="field-help">{details}</p>}
    </div>
  )
}
