export const resourceNames = ['A', 'B', 'C', 'D', 'E', 'F']
export const maxProcesses = 10

function validDimensions(processCount, resourceCount) {
  return Number.isInteger(processCount) && processCount >= 1 && processCount <= maxProcesses
    && Number.isInteger(resourceCount) && resourceCount >= 1 && resourceCount <= resourceNames.length
}

export function resizeDeadlockInputs(current, processCount, resourceCount) {
  if (!validDimensions(processCount, resourceCount)) throw new RangeError('Invalid matrix dimensions.')

  function resizeRow(row) {
    return Array.from({ length: resourceCount }, (_, j) => row?.[j] ?? 0)
  }

  function resizeMatrix(matrix) {
    return Array.from({ length: processCount }, (_, i) => resizeRow(matrix?.[i]))
  }

  return {
    processCount, resourceCount,
    allocation: resizeMatrix(current.allocation),
    maximum: resizeMatrix(current.maximum),
    available: resizeRow(current.available),
  }
}

function quantity(value) {
  if (typeof value === 'string' && /^\d+$/.test(value)) value = Number(value)
  return Number.isInteger(value) && value >= 0 && value <= 1000000 ? value : null
}

export function validateDeadlockInputs(config) {
  const { processCount, resourceCount, allocation, maximum, available } = config ?? {}
  if (!validDimensions(processCount, resourceCount)) {
    return { valid: false, error: 'Use 1 to 10 processes and 1 to 6 resource types.' }
  }

  const isRow = row => Array.isArray(row) && row.length === resourceCount
  const isMatrix = matrix => Array.isArray(matrix) && matrix.length === processCount && Array.from(matrix).every(isRow)
  if (!isMatrix(allocation) || !isMatrix(maximum) || !isRow(available)) {
    return { valid: false, error: 'Allocation, Maximum and Available must match the configured dimensions.' }
  }

  const errors = {}
  function read(value, key) {
    const units = quantity(value)
    if (units === null) {
      errors[key] = value === '' ? 'Required.' : 'Enter a whole number from 0 to 1,000,000.'
    }
    return units
  }

  const held = allocation.map((row, i) =>
    Array.from(row, (value, j) => read(value, 'allocation-' + i + '-' + j)))

  const inventory = Array.from(available, (value, j) => {
    const free = read(value, 'available-' + j)
    const column = held.map(row => row[j])
    const allocated = column.includes(null) ? null : column.reduce((sum, units) => sum + units, 0)
    const total = allocated === null || free === null ? null : allocated + free
    return { id: resourceNames[j], allocated, available: free, total }
  })

  const need = maximum.map((row, i) => Array.from(row, (value, j) => {
    const key = 'maximum-' + i + '-' + j
    const claim = read(value, key)
    const { id, total } = inventory[j]
    if (claim === null || held[i][j] === null) return null
    if (claim < held[i][j]) {
      errors[key] = 'P' + i + ', ' + id + ': Maximum must be at least ' + held[i][j] + ' (Allocation).'
      return null
    }
    if (total !== null && claim > total) {
      errors[key] = 'P' + i + ', ' + id + ': Maximum exceeds capacity (' + total + ').'
      return null
    }
    return claim - held[i][j]
  }))

  return { valid: Object.keys(errors).length === 0, errors, need, inventory }
}
