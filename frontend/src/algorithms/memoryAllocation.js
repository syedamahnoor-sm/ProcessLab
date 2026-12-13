import { checkMemoryRows, maxRows } from './memoryInputs.js'

function selectFirst(blocks, size, examined) {
  for (const block of blocks) {
    examined.push(block.id)
    if (block.remaining >= size) return block
  }
  return null
}

function selectSmallest(blocks, size, examined) {
  let best = null
  for (const block of blocks) {
    examined.push(block.id)
    if (block.remaining >= size && (!best || block.remaining < best.remaining)) best = block
  }
  return best
}

function selectLargest(blocks, size, examined) {
  let largest = null
  for (const block of blocks) {
    examined.push(block.id)
    if (block.remaining >= size && (!largest || block.remaining > largest.remaining)) largest = block
  }
  return largest
}

export function firstFit(blocks, processes) {
  return simulate('First Fit', blocks, processes, selectFirst, 'first sufficient block')
}

export function bestFit(blocks, processes) {
  return simulate('Best Fit', blocks, processes, selectSmallest, 'smallest sufficient free space')
}

export function worstFit(blocks, processes) {
  return simulate('Worst Fit', blocks, processes, selectLargest, 'largest free space')
}

export function allocateMemory(algorithm, blocks, processes) {
  if (algorithm === 'First Fit') return firstFit(blocks, processes)
  if (algorithm === 'Best Fit') return bestFit(blocks, processes)
  if (algorithm === 'Worst Fit') return worstFit(blocks, processes)
  throw new Error('Unsupported allocation algorithm.')
}

function readRows(rows) {
  if (!Array.isArray(rows) || rows.length > maxRows) throw new Error('Expected up to 50 rows.')
  const { error, errors } = checkMemoryRows([...rows])
  const message = error || errors.find(Boolean)
  if (message) throw new Error(message)
  return rows.map(({ id, size }) => ({ id, size: Number(size) }))
}

function simulate(algorithm, blockRows, processRows, select, reason) {
  const blocks = readRows(blockRows)
  const processes = readRows(processRows)
  const finalBlocks = blocks.map(({ id, size }) => ({
    id, capacity: size, used: 0, remaining: size, processes: [],
  }))
  const allocations = []
  const snapshots = []
  const allocated = []
  const unallocated = []

  function snapshot(decision) {
    snapshots.push({
      step: allocations.length,
      ...decision,
      blocks: finalBlocks.map(block => ({ ...block, processes: [...block.processes] })),
      allocated: [...allocated],
      unallocated: [...unallocated],
      pending: processes.slice(allocations.length).map(process => process.id),
    })
  }

  snapshot({
    processId: null, requirement: null, blockId: null, success: null,
    before: null, after: null, examined: [], explanation: 'All blocks are free. Requests are pending in input order.',
  })

  for (const { id, size } of processes) {
    const examined = []
    const block = select(finalBlocks, size, examined)
    const before = block?.remaining ?? null
    if (block) {
      block.used += size
      block.remaining -= size
      block.processes.push(id)
      allocated.push(id)
    } else {
      unallocated.push(id)
    }

    const decision = {
      processId: id, requirement: size, blockId: block?.id ?? null, success: Boolean(block),
      before, after: block?.remaining ?? null, examined,
      explanation: block
        ? block.id + ' had ' + before + ' KB free (' + reason + ').'
        : 'No single block had ' + size + ' KB free.',
    }
    allocations.push(decision)
    snapshot(decision)
  }

  return { algorithm, blocks, processes, allocations, finalBlocks, snapshots }
}
