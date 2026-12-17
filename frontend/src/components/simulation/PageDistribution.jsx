export default function PageDistribution({ metrics }) {
  return (
    <div className="page-distribution">
      <div aria-hidden="true" className="page-track">
        <span className="page-track-hit" style={{ width: metrics.hitRatio + '%' }} />
        <span className="page-track-fault" style={{ width: metrics.faultRatio + '%' }} />
      </div>
      <div className="page-track-legend">
        <span data-outcome="hit">Hits {metrics.hitRatio.toFixed(2)}%</span>
        <span data-outcome="fault">Faults {metrics.faultRatio.toFixed(2)}%</span>
      </div>
    </div>
  )
}
