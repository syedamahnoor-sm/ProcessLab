import { colorAt } from './colors.js'

export default function MemoryVisualization({ snapshot, processes }) {
  const largest = Math.max(...snapshot.blocks.map(block => block.capacity))
  const requests = new Map(processes.map(({ id, size }, index) =>
    [id, { size, color: colorAt(index) }]))
  const examined = new Set(snapshot.examined ?? [])

  return (
    <figure className="memory-map">
      <figcaption className="field-help">
        Bar lengths share a scale of 0 to {largest} KB. Stripes mark free space.
        Process labels follow placement order.
      </figcaption>
      <ol>
        {snapshot.blocks.map(block => {
          const selected = block.id === snapshot.blockId
          return (
            <li key={block.id} data-selected={selected} data-examined={examined.has(block.id)}>
              <div className="memory-block-head">
                <strong className="num">{block.id}</strong>
                <span className="num memory-capacity">{block.capacity} KB</span>
                {selected && <span className="badge" data-tone="ok">Selected</span>}
                {!selected && examined.has(block.id) && <span className="badge">Examined</span>}
                <span className="memory-usage num">{block.used} KB used &middot; {block.remaining} KB free</span>
              </div>
              <div className="memory-bar" aria-hidden="true" style={{ width: block.capacity * 100 / largest + '%' }}>
                {block.processes.map(id => {
                  const { size, color } = requests.get(id)
                  return <span key={id} className="memory-segment" style={{ width: size * 100 / block.capacity + '%', '--process-color': color }}>
                    <span>{id}</span>
                  </span>
                })}
                {block.remaining > 0 && <span className="memory-free" style={{ width: block.remaining * 100 / block.capacity + '%' }} />}
              </div>
              {block.processes.length > 0 && <div className="memory-labels">
                {block.processes.map(id => (
                  <span key={id} className="process-chip" style={{ '--process-color': requests.get(id).color }}>
                    {id} &middot; {requests.get(id).size} KB
                  </span>
                ))}
              </div>}
            </li>
          )
        })}
      </ol>
    </figure>
  )
}
