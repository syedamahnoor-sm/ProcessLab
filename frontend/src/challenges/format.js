export function formatAnswer(answer) {
  const value = answer?.value ?? answer
  if (Array.isArray(value)) return value.join(' → ')
  if (value === null || value === undefined) return 'Unavailable'
  return String(value)
}
