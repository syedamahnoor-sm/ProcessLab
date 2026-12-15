export const algorithms = {
  'cpu-scheduling': ['FCFS', 'SJF', 'SRTF', 'Round Robin', 'Priority Scheduling'],
  'memory-allocation': ['First Fit', 'Best Fit', 'Worst Fit'],
  'page-replacement': ['FIFO', 'LRU', 'Optimal'],
  'deadlock-avoidance': ["Banker's Algorithm"],
  'disk-scheduling': ['FCFS', 'SSTF', 'SCAN', 'C-SCAN', 'LOOK'],
}

const integer = (n, min = 0, max = 1_000_000) => Number.isInteger(n) && n >= min && n <= max

function fields(obj, allowed) {
  return obj != null && Object.getPrototypeOf(obj) === Object.prototype &&
    Object.keys(obj).every(key => allowed.includes(key))
}

function list(values, limit, check) {
  return Array.isArray(values) && integer(values.length, 1, limit) && Array.from(values).every(check)
}

function namedRows(rows, keys, check) {
  const ids = new Set()
  return list(rows, 50, row => {
    if (!fields(row, keys) || typeof row.id !== 'string' || row.id.trim() !== row.id ||
        !integer(row.id.length, 1, 32) || ids.has(row.id)) return false
    ids.add(row.id)
    return check(row)
  })
}

function cpu(config, algorithm) {
  if (!fields(config, ['processes', 'quantum'])) return false
  if (!namedRows(config.processes, ['id', 'arrivalTime', 'burstTime', 'priority'], row =>
    row.id !== 'IDLE' && integer(row.arrivalTime) && integer(row.burstTime, 1) &&
    (integer(row.priority) || (!Object.hasOwn(row, 'priority') && algorithm !== 'Priority Scheduling'))
  )) return false
  if (!integer(config.quantum, 1)) return algorithm !== 'Round Robin' && !Object.hasOwn(config, 'quantum')
  return algorithm !== 'Round Robin' ||
    config.processes.reduce((sum, row) => sum + Math.ceil(row.burstTime / config.quantum), 0) <= 2000
}

function memory(config) {
  const valid = rows => namedRows(rows, ['id', 'size'], row => integer(row.size, 1))
  return fields(config, ['blocks', 'processes']) && valid(config.blocks) && valid(config.processes)
}

function pages(config) {
  return fields(config, ['references', 'frameCount']) && integer(config.frameCount, 1, 10) &&
    list(config.references, 100, page => integer(page, 0, 9999))
}

function deadlock(config) {
  if (!fields(config, ['processCount', 'resourceCount', 'allocation', 'maximum', 'available'])) return false
  const { processCount, resourceCount, allocation, maximum, available } = config
  if (!integer(processCount, 1, 10) || !integer(resourceCount, 1, 6)) return false
  const vector = row => list(row, resourceCount, n => integer(n)) && row.length === resourceCount
  const matrix = rows => list(rows, processCount, vector) && rows.length === processCount
  if (!vector(available) || !matrix(allocation) || !matrix(maximum)) return false
  const capacity = available.map((n, j) => allocation.reduce((total, row) => total + row[j], n))
  return maximum.every((row, i) => row.every((n, j) => n >= allocation[i][j] && n <= capacity[j]))
}

function disk(config, algorithm) {
  if (!fields(config, ['queue', 'head', 'maximum', 'direction'])) return false
  const { queue, head, maximum, direction } = config
  const optional = ['FCFS', 'SSTF'].includes(algorithm)
  return integer(maximum, 1) && integer(head, 0, maximum) &&
    list(queue, 100, n => integer(n, 0, maximum)) &&
    (['left', 'right'].includes(direction) || (optional && !Object.hasOwn(config, 'direction')))
}

const validators = {
  'cpu-scheduling': cpu,
  'memory-allocation': memory,
  'page-replacement': pages,
  'deadlock-avoidance': deadlock,
  'disk-scheduling': disk,
}

export function validSimulation(module, algorithm, config) {
  return typeof module === 'string' && Object.hasOwn(algorithms, module) &&
    algorithms[module].includes(algorithm) && validators[module](config, algorithm)
}
