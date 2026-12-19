import { useEffect, useRef } from 'react'

const rowHeight = 32

export default function DiskGraph({ result, step }) {
  const scroller = useRef(null)
  const points = result.snapshots.slice(0, step + 1)
  const x = cylinder => cylinder / result.maximum * 100 + '%'

  useEffect(() => {
    const box = scroller.current
    const offset = step * rowHeight
    if (offset < box.scrollTop || offset + rowHeight > box.scrollTop + box.clientHeight) {
      box.scrollTop = offset - box.clientHeight / 2
    }
  }, [step])

  return (
    <figure className="disk-graph">
      <figcaption className="kicker">Head path through event {step}</figcaption>
      <p className="field-help">Cylinders increase from left to right. Rows show event order, independent of time. Circles mark services, squares mark boundaries and dashed lines mark wraps. The ring marks the current head.</p>
      <div className="disk-axis"><span>Event</span><span>0</span><span>{result.maximum}</span><span>Head</span></div>
      <div ref={scroller} className="disk-plot" role="region" tabIndex={0}
        aria-label="Head movement by event. Scroll for earlier events or use the movement history below.">
        <svg width="100%" height={points.length * rowHeight} role="img"
          aria-label={'Head starts at ' + result.initialHead + ' and reaches ' + points.at(-1).head + ' after ' + step + ' events.'}>
          {points.map(point => {
            const y = (point.step + 0.5) * rowHeight
            const current = step === point.step
            return (
              <g key={point.step} data-type={point.type} data-active={current}>
                <title>{point.step + ' / ' + (point.requestId ?? point.type) + ' / cylinder ' + point.head}</title>
                <line x1="0" x2="100%" y1={y} y2={y} stroke="var(--line)" strokeDasharray="2 3" />
                <text x="-14" y={y} textAnchor="end">{point.step}</text>
                <text x="100%" dx="14" y={y}>{point.head}</text>
                {point.step > 0 && (
                  <line x1={x(point.previous)} x2={x(point.head)} y1={y - rowHeight} y2={y}
                    stroke={point.type === 'wrap' ? 'var(--signal-ink)' : 'var(--m-disk)'} strokeWidth="2.25" strokeDasharray={point.type === 'wrap' ? '6 4' : undefined} />
                )}
                {point.type === 'boundary'
                  ? <rect x={x(point.head)} y={y - 5} width="10" height="10" transform="translate(-5 0)" fill="var(--warn)" />
                  : <circle cx={x(point.head)} cy={y} r="5" stroke="var(--m-disk)" strokeWidth="2"
                      fill={point.type === 'service' ? 'var(--m-disk)' : 'white'} />}
                {current && <circle cx={x(point.head)} cy={y} r="10" stroke="var(--signal)" strokeWidth="2.5" fill="none" />}
              </g>
            )
          })}
        </svg>
      </div>
    </figure>
  )
}
