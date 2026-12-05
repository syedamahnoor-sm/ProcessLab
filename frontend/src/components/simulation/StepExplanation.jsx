export default function StepExplanation({ step, explanation, details }) {
  return (
    <div className="step-explanation">
      <h3>{step == null ? 'Step explanation' : `Step ${step}`}</h3>
      <p>{explanation}</p>
      {details && <p className="field-help">{details}</p>}
    </div>
  )
}
