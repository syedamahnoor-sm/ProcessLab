import { useEffect, useRef } from 'react'
import { colorMap, idleColor } from './colors.js'

const minimumLabelGap = 28

// Boundary ticks at every segment edge, thinned so labels never overlap at the minimum chart width.
function axisTicks(timeline, totalTime, chartWidth) {
  const times = [...new Set([timeline[0]?.startTime ?? 0, ...timeline.map(({ endTime }) => endTime)])]
  const scale = chartWidth / totalTime
  const labelled = []
  for (const time of times) {
    const x = time * scale
    if (!labelled.length || x - labelled.at(-1).x >= minimumLabelGap) labelled.push({ time, x })
    else if (time === totalTime) labelled[labelled.length - 1] = { time, x }
  }
  const shown = new Set(labelled.map(({ time }) => time))
  return times.map(time => ({ time, label: shown.has(time) }))
}

export default function GanttChart({ timeline, processes, time, totalTime }) {
  const viewport = useRef(null)
  const cursor = useRef(null)
  const colors = colorMap(processes)
  colors.set('IDLE', idleColor)
  const active = timeline.find(({ endTime }) => endTime > time)
  const chartWidth = Math.max(560, timeline.length * 76)
  const ticks = axisTicks(timeline, totalTime, chartWidth)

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
        <strong className="gantt-clock"><span>Time</span> {time} / {totalTime}</strong>
        <span className="gantt-active">
          {active ? <><i style={{ background: colors.get(active.processId) }} aria-hidden="true" />{active.processId} · {active.startTime}–{active.endTime}</> : 'Simulation complete'}
        </span>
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
              const state = executed === duration ? 'done' : executed > 0 ? 'running' : 'pending'
              return (
                <li key={startTime} className="gantt-segment"
                  title={label} aria-label={label} data-idle={processId === 'IDLE'} data-state={state}
                  data-current={active?.startTime === startTime}
                  style={{ flexGrow: duration, '--process-color': colors.get(processId) }}>
                  <span className="gantt-fill" style={{ width: `${executed / duration * 100}%` }} />
                  {width >= 34 && (
                    <span className="gantt-label">{processId}
                      {width >= range.length * 8.5 && <small>{range}</small>}
                    </span>
                  )}
                </li>
              )
            })}
          </ol>
          <ol className="gantt-axis" aria-hidden="true">
            {ticks.map(({ time: tick, label }) => (
              <li key={tick} data-label={label} style={{ left: `${tick / totalTime * 100}%` }}>{label && tick}</li>
            ))}
          </ol>
          <span className="gantt-cursor" ref={cursor} aria-hidden="true" style={{ left: `${time / totalTime * 100}%` }} />
        </div>
      </div>
      <ul className="gantt-legend" aria-label="Process colors">
        {[...colors].filter(([id]) => id !== 'IDLE' || timeline.some(({ processId }) => processId === id))
          .map(([id, color]) => <li key={id} data-idle={id === 'IDLE'}><span style={{ background: color }} />{id}</li>)}
      </ul>
    </figure>
  )
}
