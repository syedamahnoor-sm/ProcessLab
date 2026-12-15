import { simulateDisk } from './diskScheduling.js'
import { diskScheduling } from '../modules.js'

export function diskMetrics(result, snapshot) {
  const events = result.events.slice(0, snapshot.step)
  const count = snapshot.completedCount
  return {
    head: snapshot.head, total: result.totalRequests, completed: count,
    pending: snapshot.remainingCount, progress: count / result.totalRequests * 100,
    events: snapshot.step, distance: snapshot.distance, movement: snapshot.cumulative,
    average: count ? snapshot.cumulative / count : null,
    boundary: events.find(event => event.type === 'boundary')?.distance ?? 0,
    wrap: events.find(event => event.type === 'wrap')?.distance ?? 0,
  }
}

export function compareDisks(names, config) {
  if (!Array.isArray(names) || names.length < 2 || new Set(names).size !== names.length ||
      !names.every(name => diskScheduling.algorithms.includes(name))) {
    throw new RangeError('Choose at least two distinct disk algorithms.')
  }
  return names.map(algorithm => {
    const run = simulateDisk({ ...config, algorithm })
    return {
      id: algorithm, total: run.totalMovement, average: run.averageMovement,
      head: run.finalHead, events: run.events.length,
      boundary: run.boundaryDistance, wrap: run.wrapDistance,
    }
  })
}

export function lowestMovement(rows, field) {
  const minimum = Math.min(...rows.map(row => row[field]))
  return rows.filter(row => row[field] === minimum).map(row => row.id)
}
