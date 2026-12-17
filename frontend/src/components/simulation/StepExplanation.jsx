export default function StepExplanation({ step, explanation, details, playing = false }) {
  return (
    <div className="step-explanation">
      <h3 className="step-label">{step == null ? 'Step explanation' : `Step ${step}`}</h3>
      <p className="step-text" aria-live={playing ? 'off' : 'polite'} aria-atomic="true">
        <span key={step} className="step-flash">{explanation}</span>
      </p>
      {details && <p className="step-details">{details}</p>}
    </div>
  )
}
