const colors = ['#175849', '#884725', '#385789', '#714572', '#576526', '#146778']

export default function MemoryVisualization({ snapshot, processes }) {
  const largest = Math.max(...snapshot.blocks.map(block => block.capacity))
  const requests = new Map(processes.map(({ id, size }, index) =>
    [id, { size, color: colors[index % colors.length] }]))

  return (
    <figure className="memory-map">
      <figcaption className="field-help">
        Bar lengths share a scale of 0 to {largest} KB. Stripes mark free space.
        Process labels follow placement order.
      </figcaption>
      <ol>
        {snapshot.blocks.map(block => (
          <li key={block.id} data-selected={block.id === snapshot.blockId}>
            <div className="flex flex-wrap justify-between gap-x-3">
              <strong>{block.id} &middot; {block.capacity} KB</strong>
              <span>{block.used} KB used &middot; {block.remaining} KB free</span>
            </div>
            <div className="memory-bar" aria-hidden="true" style={{ width: block.capacity * 100 / largest + '%' }}>
              {block.processes.map(id => {
                const { size, color } = requests.get(id)
                return <span key={id} style={{ width: size * 100 / block.capacity + '%', backgroundColor: color }} />
              })}
              {block.remaining > 0 && <span className="memory-free" style={{ width: block.remaining * 100 / block.capacity + '%' }} />}
            </div>
            <div className="memory-labels">
              {block.processes.map(id => (
                <span key={id}>
                  <i aria-hidden="true" style={{ backgroundColor: requests.get(id).color }} />
                  {id} &middot; {requests.get(id).size} KB
                </span>
              ))}
            </div>
          </li>
        ))}
      </ol>
    </figure>
  )
}
