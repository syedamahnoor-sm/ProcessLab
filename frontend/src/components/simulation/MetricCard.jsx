export default function MetricCard({ label, value, unit, explanation }) {
  const unavailable = value == null
  return (
    <div className="metric-card">
      <dt>{label}</dt>
      <dd className="metric-value" data-unavailable={unavailable}>
        {unavailable ? 'Unavailable' : <>{value}{unit && <>{' '}<small>{unit}</small></>}</>}
      </dd>
      {explanation && <dd className="field-help">{explanation}</dd>}
    </div>
  )
}
