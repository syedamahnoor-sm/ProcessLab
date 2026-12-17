import EmptyState from './EmptyState.jsx'

export default function ResultsTable({ columns, rows, caption, emptyMessage = 'No results available.' }) {
  if (!rows.length) return <EmptyState message={emptyMessage} />

  return (
    <div className="simulation-table-scroll" role="region" aria-label={caption} tabIndex={0}>
      <table className="simulation-results-table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>{columns.map(({ key, label }) => <th scope="col" key={key}>{label}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map(({ key }, index) => index === 0
                ? <th scope="row" key={key}>{row[key]}</th>
                : <td key={key} className={key === 'explanation' ? 'cell-prose' : undefined}>{row[key]}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
