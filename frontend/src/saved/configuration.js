import { validSimulation } from '../../../shared/simulationValidation.mjs'
import { parsePageInputs } from '../algorithms/pageInputs.js'
import { validateDiskInputs } from '../algorithms/diskInputs.js'
import { validateDeadlockInputs } from '../algorithms/deadlockInputs.js'
import { simulatorModules } from '../modules.js'

export const modules = Object.fromEntries(simulatorModules.map(item => [item.path.split('/').at(-1), item]))
export const validId = id => typeof id === 'string' && /^[a-f0-9]{24}$/i.test(id)

// Restored lists can have gaps or custom identifiers.
export function nextRowNumber(rows, prefix, start) {
  let next = start
  while (rows.some(row => row.id === prefix + next)) next++
  return next
}

function number(value) {
  return /^\d+$/.test(value) ? Number(value) : NaN
}

function inputs(module, data) {
  switch (module) {
    case 'cpu-scheduling':
      return {
        processes: data.processes.map(({ id, arrival, burst, priority }) => ({
          id, arrivalTime: number(arrival), burstTime: number(burst),
          ...(priority !== '' ? { priority: number(priority) } : {}),
        })),
        ...(data.quantum !== '' ? { quantum: number(data.quantum) } : {}),
      }
    case 'memory-allocation': {
      const rows = items => items.map(({ id, size }) => ({ id, size: number(size) }))
      return { blocks: rows(data.blocks), processes: rows(data.processes) }
    }
    case 'page-replacement': {
      const { references, frameCount } = parsePageInputs(data.algorithm, data.text, data.frames)
      return { references, frameCount }
    }
    case 'deadlock-avoidance': {
      if (!validateDeadlockInputs(data).valid) return null
      const matrix = rows => rows.map(row => row.map(Number))
      return {
        processCount: data.processCount, resourceCount: data.resourceCount,
        allocation: matrix(data.allocation), maximum: matrix(data.maximum), available: data.available.map(Number),
      }
    }
    case 'disk-scheduling': {
      const { valid, requests } = validateDiskInputs(data)
      if (!valid) return null
      return { queue: requests.map(r => r.cylinder), head: Number(data.head),
        maximum: Number(data.maximum), direction: data.direction }
    }
  }
}

export function normalize(module, data) {
  const algorithm = module === 'deadlock-avoidance' ? modules[module].algorithms[0] : data.algorithm
  const configuration = inputs(module, data)
  return validSimulation(module, algorithm, configuration) ? { module, algorithm, configuration } : null
}

export function restore(record, module) {
  if (record.module !== module) throw Error('This record belongs to another simulator.')
  if (record.schemaVersion !== 1) throw Error('This saved version is unsupported.')
  const { algorithm, configuration: config } = record
  if (!validSimulation(module, algorithm, config)) throw Error('Invalid saved configuration.')
  switch (module) {
    case 'cpu-scheduling':
      return { algorithm, quantum: String(config.quantum ?? ''),
        processes: config.processes.map(row => ({
          id: row.id, arrival: String(row.arrivalTime), burst: String(row.burstTime),
          priority: String(row.priority ?? ''),
        })) }
    case 'memory-allocation': {
      const rows = list => list.map(({ id, size }) => ({ id, size: String(size) }))
      return { algorithm, blocks: rows(config.blocks), processes: rows(config.processes) }
    }
    case 'page-replacement':
      return { algorithm, text: config.references.join(', '), frames: String(config.frameCount) }
    case 'deadlock-avoidance':
      return structuredClone(config)
    case 'disk-scheduling':
      return { algorithm, queue: config.queue.join(', '), head: String(config.head),
        maximum: String(config.maximum), direction: config.direction ?? 'right' }
  }
}
