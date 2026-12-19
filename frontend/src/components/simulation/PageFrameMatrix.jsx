import { useEffect, useRef } from 'react'

// Move only the horizontal viewport, leaving the document and keyboard focus in place.
function showColumn(container, button) {
  const label = container.querySelector('th[scope="row"]')
  const bounds = container.getBoundingClientRect()
  const left = bounds.left + (label?.offsetWidth ?? 0)
  const cell = button.getBoundingClientRect()
  if (cell.left < left) container.scrollLeft -= left - cell.left + 4
  else if (cell.right > bounds.right) container.scrollLeft += cell.right - bounds.right + 4
}

export default function PageFrameMatrix({ snapshots, step, onSelect }) {
  const timeline = useRef(null)
  const matrix = useRef(null)
  const columns = snapshots.slice(1)

  useEffect(() => {
    function revealStep() {
      for (const area of [timeline.current, matrix.current]) {
        const current = area.querySelector('[aria-current="step"]')
        if (current) showColumn(area, current)
        else area.scrollLeft = 0
      }
    }
    revealStep()
    window.addEventListener('resize', revealStep)
    return () => window.removeEventListener('resize', revealStep)
  }, [step])

  function navigate(event, index, area) {
    const positions = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: columns.length - 1 }
    const target = positions[event.key]
    if (target === undefined) return
    event.preventDefault()
    if (target < 0 || target >= columns.length) return
    area.current.querySelectorAll('button')[target].focus({ preventScroll: true })
    onSelect(target + 1)
  }

  function referenceButton(state, compact) {
    const outcome = state.step > step ? 'Pending' : state.hit ? 'Hit' : 'Fault'
    const area = compact ? matrix : timeline
    return (
      <button type="button" key={state.step} data-outcome={outcome.toLowerCase()} aria-current={step === state.step ? 'step' : undefined}
        aria-label={'Reference ' + state.step + ', page ' + state.page + ', ' + outcome}
        tabIndex={state.step === (step || 1) ? 0 : -1}
        onKeyDown={event => navigate(event, state.index, area)}
        onFocus={event => showColumn(area.current, event.currentTarget)}
        onClick={() => onSelect(state.step)}>
        <small>#{state.step}</small>
        <strong>{state.page}</strong>
        {!compact && <small>{outcome}</small>}
      </button>
    )
  }

  return (
    <>
      <h3 className="kicker mt-4">Reference timeline</h3>
      <p className="field-help">Choose a reference here or in the matrix header to pause and inspect it.
        Scroll sideways or use the left and right arrows, Home and End.</p>
      <div ref={timeline} className="page-timeline" role="group" aria-label="Reference timeline">
        {columns.map(state => referenceButton(state, false))}
      </div>
      <h3 className="kicker mt-4">Frame history</h3>
      <p className="field-help mb-2">Each column shows memory after the request. Bold cells mark the accessed frame. Dashes mean pending.</p>
      <div className="page-matrix simulation-table-scroll" ref={matrix} tabIndex={0} role="region" aria-label="Frame history">
        <table>
          <caption className="sr-only">Page references and resulting frames in input order</caption>
          <thead>
            <tr>
              <th scope="col">Page</th>
              {columns.map(state => (
                <th key={state.step} scope="col">{referenceButton(state, true)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {snapshots[0].frames.map((_, index) => (
              <tr key={index}>
                <th scope="row">Frame {index + 1}</th>
                {columns.map(state => {
                  const pending = state.step > step
                  const affected = !pending && state.frameIndex === index
                  return (
                    <td key={state.step} data-current={step === state.step} data-affected={affected}
                      data-outcome={affected ? (state.hit ? 'hit' : 'fault') : undefined} data-empty={!pending && state.frames[index] == null}>
                      {affected && <span className="sr-only">Accessed frame, </span>}
                      {pending ? '-' : state.frames[index] ?? 'Empty'}
                    </td>
                  )
                })}
              </tr>
            ))}
            <tr>
              <th scope="row">Result</th>
              {columns.map(state => (
                <td key={state.step} data-current={step === state.step}
                  data-outcome={state.step > step ? 'pending' : state.hit ? 'hit' : 'fault'}>
                  {state.step > step ? '-' : state.hit ? 'Hit' : 'Fault'}
                  {state.step <= step && state.replaced && <small className="evicted">out {state.evicted}</small>}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </>
  )
}
