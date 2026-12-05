export default function MetricCard({ label, value, unit, explanation }) {
  return (
    <div className="metric-card">
      <dt>{label}</dt>
      <dd>{value == null ? 'Unavailable' : <>{value}{unit && ` ${unit}`}</>}</dd>
      {explanation && <dd className="field-help">{explanation}</dd>}
    </div>
  )
}
