import { useEffect, useRef } from 'react'

const processColors = ['#24604e', '#354d83', '#82482f', '#673f76', '#876023', '#12616d', '#8c3f55', '#4d5f29']

export default function GanttChart({ timeline, processes, time, totalTime }) {
  const viewport = useRef(null)
  const cursor = useRef(null)
  const colors = new Map(processes.map(({ id }, index) => [id, processColors[index % processColors.length]]))
  colors.set('IDLE', '#535d56')
  const active = timeline.find(({ endTime }) => endTime > time)
  const chartWidth = Math.max(560, timeline.length * 76)

  useEffect(() => {
    function revealCursor() {
      const view = viewport.current
      const marker = cursor.current.offsetLeft
      if (marker < view.scrollLeft || marker > view.scrollLeft + view.clientWidth - 16) {
        view.scrollLeft = marker - view.clientWidth / 2
      }
    }
    revealCursor()
    window.addEventListener('resize', revealCursor)
    return () => window.removeEventListener('resize', revealCursor)
  }, [time])

  return (
    <figure className="gantt">
      <figcaption className="gantt-caption">
        <strong>Time {time} / {totalTime}</strong>
        <span>{active ? `${active.processId} · ${active.startTime}–${active.endTime}` : 'Simulation complete'}</span>
      </figcaption>
      <div className="gantt-scroll" role="region" aria-label="Scrollable CPU Gantt chart" tabIndex={0} ref={viewport}>
        <div className="gantt-track" style={{ minWidth: chartWidth }}>
          <ol className="gantt-segments" aria-label="Execution segments">
            {timeline.map(({ processId, startTime, endTime }) => {
              const duration = endTime - startTime
              const executed = Math.max(0, Math.min(time - startTime, duration))
              const label = `${processId}, time ${startTime} to ${endTime}`
              const range = `${startTime}–${endTime}`
              // Keep the full interval in the tooltip and accessible name on narrow slices.
              const width = chartWidth * duration / totalTime
              return (
                <li key={startTime} className="gantt-segment"
                  title={label} aria-label={label} data-idle={processId === 'IDLE'}
                  data-current={active?.startTime === startTime}
                  style={{ flexGrow: duration, '--process-color': colors.get(processId) }}>
                  <span className="gantt-fill" style={{ width: `${executed / duration * 100}%` }} />
                  {width >= 48 && (
                    <span className="gantt-label">{processId}
                      {width >= range.length * 9 && <small>{range}</small>}
                    </span>
                  )}
                </li>
              )
            })}
          </ol>
          <span className="gantt-cursor" ref={cursor} aria-hidden="true" style={{ left: `${time / totalTime * 100}%` }} />
        </div>
      </div>
      <ul className="gantt-legend" aria-label="Process colors">
        {[...colors].filter(([id]) => id !== 'IDLE' || timeline.some(({ processId }) => processId === id))
          .map(([id, color]) => <li key={id}><span style={{ background: color }} />{id}</li>)}
      </ul>
    </figure>
  )
}
