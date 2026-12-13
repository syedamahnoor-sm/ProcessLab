export const maxRows = 50

function sizeError(size) {
  if (typeof size === 'number') size = String(size)
  if (typeof size !== 'string' || !size.trim()) return 'Enter a size in KB.'
  if (!/^\d+$/.test(size) || Number(size) < 1) return 'Enter a positive whole number.'
  if (Number(size) > 1000000) return 'Enter at most 1,000,000 KB.'
  return ''
}

export function checkMemoryRows(rows) {
  let error = ''
  if (!rows.length) error = 'Add at least one row.'
  else if (rows.length > maxRows) error = 'Use at most 50 rows.'
  else if (rows.some(row => typeof row?.id !== 'string' || !row.id.trim())) error = 'Enter a valid ID.'
  else if (new Set(rows.map(row => row.id)).size !== rows.length) error = 'IDs must be unique.'

  const errors = rows.map(row => sizeError(row?.size))
  const total = error || errors.some(Boolean)
    ? null
    : rows.reduce((sum, row) => sum + Number(row.size), 0)
  return { error, errors, total }
}
