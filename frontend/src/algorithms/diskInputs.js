import { diskScheduling } from '../modules.js'

export function initialDiskInputs() {
  return { algorithm: 'FCFS', queue: '', head: '0', maximum: '199', direction: 'right' }
}

export function diskExample(algorithm) {
  return { ...initialDiskInputs(), algorithm, queue: '98, 183, 37, 122, 14, 124, 65, 67', head: '53' }
}

export function usesDirection(algorithm) {
  return ['SCAN', 'C-SCAN', 'LOOK'].includes(algorithm)
}

function integer(value, minimum, maximum) {
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) value = Number(value)
  return Number.isInteger(value) && value >= minimum && value <= maximum ? value : null
}

export function parseDiskQueue(queue, maximum) {
  const text = typeof queue === 'string' ? queue.trim() : ''
  if (!text) return { error: 'Enter at least one cylinder request.' }
  if (!/^\d+(?:(?:\s*,\s*|\s+)\d+)*$/.test(text)) {
    return { error: 'Use whole numbers separated by whitespace or commas. Include a value on both sides of each comma.' }
  }
  const tokens = text.split(/[,\s]+/)
  if (tokens.length > 100) return { error: 'Enter at most 100 requests.' }
  const requests = []
  for (const [index, token] of tokens.entries()) {
    const cylinder = integer(token, 0, maximum)
    const id = 'R' + (index + 1)
    if (cylinder === null) return { error: id + ' must be between 0 and ' + maximum + '.' }
    requests.push({ id, cylinder })
  }
  return { requests }
}

export function validateDiskInputs(config) {
  const errors = {}
  const { algorithm, direction } = config
  if (!diskScheduling.algorithms.includes(algorithm)) errors.algorithm = 'Choose a supported algorithm.'
  if (usesDirection(algorithm) && !['left', 'right'].includes(direction)) {
    errors.direction = 'Choose a starting direction.'
  }
  const maximum = integer(config.maximum, 1, 1000000)
  if (maximum === null) errors.maximum = 'Enter a whole number from 1 to 1,000,000.'
  const limit = maximum ?? 1000000
  const head = integer(config.head, 0, limit)
  if (head === null) errors.head = 'Enter a whole number from 0 to ' + limit + '.'
  const parsed = parseDiskQueue(config.queue, limit)
  if (parsed.error) errors.queue = parsed.error

  // A missing range prevents confirming that the head and requests fit.
  const requests = maximum === null ? null : parsed.requests ?? null
  const cylinders = requests?.map(request => request.cylinder)
  const comparable = cylinders && head !== null
  const summary = {
    algorithm: errors.algorithm ? null : algorithm,
    direction: usesDirection(algorithm) && !errors.direction ? direction : null,
    minimum: 0, maximum, total: maximum === null ? null : maximum + 1,
    head: maximum === null ? null : head,
    count: cylinders?.length ?? null,
    unique: cylinders ? new Set(cylinders).size : null,
    lowest: cylinders ? Math.min(...cylinders) : null,
    highest: cylinders ? Math.max(...cylinders) : null,
    below: comparable ? cylinders.filter(n => n < head).length : null,
    at: comparable ? cylinders.filter(n => n === head).length : null,
    above: comparable ? cylinders.filter(n => n > head).length : null,
  }
  return { valid: Object.keys(errors).length === 0, errors, requests, summary }
}

// Only the preview groups coincident markers. The queue retains every request.
export function diskPreview(requests, head, maximum) {
  const position = cylinder => cylinder / maximum * 100
  const counts = new Map()
  for (const { cylinder } of requests) counts.set(cylinder, (counts.get(cylinder) ?? 0) + 1)
  const ticks = new Set([0, Math.floor(maximum / 2), maximum])
  // Leave two percentage points between marks in the same row so that
  // even adjacent cylinders remain distinct on a narrow screen.
  const lanes = []
  const markers = Array.from(counts, ([cylinder, count]) => {
    const left = position(cylinder)
    let lane = 0
    while (lanes[lane]?.some(other => Math.abs(other - left) < 2)) lane++
    if (!lanes[lane]) lanes[lane] = []
    lanes[lane].push(left)
    return { cylinder, count, position: left, lane }
  })
  return {
    headPosition: position(head),
    ticks: Array.from(ticks, cylinder => ({ cylinder, position: position(cylinder) })),
    markers, laneCount: lanes.length,
  }
}
