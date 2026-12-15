import { diskPreview } from '../../algorithms/diskInputs.js'
import EmptyState from './EmptyState.jsx'

export default function DiskTrack({ requests, head, maximum, snapshot }) {
  if (!requests || head === null) {
    return <EmptyState message="Enter a valid queue, cylinder range and head position to preview the disk." />
  }
  const { headPosition, ticks, markers, laneCount } = diskPreview(requests, head, maximum)
  const done = new Map()
  if (snapshot) {
    for (const { id, cylinder } of requests) {
      if (snapshot.completed.includes(id)) done.set(cylinder, (done.get(cylinder) ?? 0) + 1)
    }
  }

  function describe({ cylinder, count }) {
    const served = done.get(cylinder) ?? 0
    return 'Cylinder ' + cylinder + ' has ' + (count - served) + ' pending' +
      (snapshot ? ' and ' + served + ' serviced' : '')
  }

  return (
    <figure>
      <figcaption className="disk-legend">
        <span>{snapshot ? 'Current' : 'Initial'} head at {head}</span>
        <span>Pending</span>
        {snapshot && <span>Serviced</span>}
        {snapshot?.requestId && <strong>Current service {snapshot.requestId} at {head}</strong>}
      </figcaption>
      <div className="disk-track" style={{ '--lanes': laneCount }}>
        <span className="disk-head" aria-hidden="true" style={{ left: headPosition + '%' }} />
        {markers.map(marker => {
          const { cylinder, count, position, lane } = marker
          const served = done.get(cylinder) ?? 0
          const label = describe(marker)
          return (
            <span key={cylinder} className="disk-marker" role="img" aria-label={label} title={label}
              data-current={snapshot?.cylinder === cylinder} data-served={served === count ? 'all' : served ? 'some' : 'none'}
              style={{ left: position + '%', top: lane * 100 / laneCount + '%' }} />
          )
        })}
        {ticks.map(({ cylinder, position }) => (
          <span key={cylinder} className="disk-tick" style={{ left: position + '%' }}>{cylinder}</span>
        ))}
      </div>
      <p className="field-help">Nearby cylinders use separate rows. {snapshot
        ? 'Split marks have both pending and serviced requests.'
        : 'The queue lists every request in input order.'}</p>
      {markers.filter(marker => marker.count > 1).map(marker => (
        <p className="field-help" key={marker.cylinder}>{describe(marker)}.</p>
      ))}
    </figure>
  )
}
