// Horizontal bars for comparing algorithms on one measure. Values always appear as text,
// and leaders carry a text badge so the result never depends on color alone.
export default function ComparisonBars({ rows, value, format = item => item, maximum, leaders = [], leaderLabel, caption, note, children }) {
  const top = maximum ?? Math.max(...rows.map(value))
  const allTie = leaders.length === rows.length
  return (
    <figure className="compare-chart">
      <figcaption>{caption}</figcaption>
      {children}
      {note && <p className="field-help">{note}</p>}
      <ul className="compare-bars">
        {rows.map(row => {
          const leader = !allTie && leaders.includes(row.id)
          return (
            <li key={row.id} data-leader={leader}>
              <span className="compare-name">{row.id}</span>
              <span className="compare-track" aria-hidden="true">
                <span style={{ width: (top ? value(row) / top * 100 : 0) + '%' }} />
              </span>
              <strong className="num">{format(value(row))}</strong>
              <span className="compare-flag">{leader && <span className="badge" data-tone="dark">{leaderLabel}</span>}</span>
            </li>
          )
        })}
      </ul>
    </figure>
  )
}

export function Leaders({ title = 'Best results by objective', items, children }) {
  return (
    <div className="cpu-comparison-notes">
      <h3 className="kicker">{title}</h3>
      <dl className="leader-grid">
        {items.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      {children}
    </div>
  )
}
