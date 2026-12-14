import { allocateMemory } from './memoryAllocation.js'

export function memoryMetrics(result, snapshot = result.snapshots.at(-1)) {
  const total = result.blocks.reduce((sum, block) => sum + block.size, 0)
  const requested = result.processes.reduce((sum, process) => sum + process.size, 0)
  const used = snapshot.blocks.reduce((sum, block) => sum + block.used, 0)
  const free = total - used
  const largest = Math.max(...snapshot.blocks.map(block => block.remaining))
  const allocated = snapshot.allocated.length
  const pending = snapshot.pending.length

  return {
    total, requested, used, free, largest, allocated, pending,
    unallocated: snapshot.unallocated.length,
    regions: snapshot.blocks.filter(block => block.remaining > 0).length,
    utilization: used / total * 100,
    success: pending ? null : allocated / result.processes.length * 100,
    external: free ? (1 - largest / free) * 100 : 0,
    internal: 0,
  }
}

export function compareMemory(names, blocks, processes) {
  if (!Array.isArray(names) || names.length < 2 || names.length > 3 || new Set(names).size !== names.length) {
    throw new Error('Select two or three different algorithms.')
  }
  return Array.from(names, id => ({ id, ...memoryMetrics(allocateMemory(id, blocks, processes)) }))
}

export function memoryLeaders(rows, key) {
  const values = rows.map(row => row[key])
  const best = key === 'external' ? Math.min(...values) : Math.max(...values)
  return rows.filter(row => row[key] === best).map(row => row.id)
}
