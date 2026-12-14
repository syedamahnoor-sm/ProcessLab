export default function PageDistribution({ metrics }) {
  return (
    <div className="page-distribution">
      <div aria-hidden="true" className="page-track">
        <span style={{ width: metrics.hitRatio + '%' }} />
      </div>
      <div className="flex flex-wrap justify-between gap-x-2 field-help">
        <span>Hits {metrics.hitRatio.toFixed(2)}%</span>
        <span>Faults {metrics.faultRatio.toFixed(2)}%</span>
      </div>
    </div>
  )
}
