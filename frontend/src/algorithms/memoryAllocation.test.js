import test from 'node:test'
import assert from 'node:assert/strict'
import { allocateMemory } from './memoryAllocation.js'

const rows = (prefix, sizes) => sizes.map((size, i) => ({ id: prefix + (i + 1), size }))
const ids = rows => rows.map(row => row.id)
const examples = [
  ['First Fit', ['B2', 'B5', 'B2', null], [100, 176, 200, 300, 183]],
  ['Best Fit', ['B4', 'B2', 'B3', 'B5'], [100, 83, 88, 88, 174]],
  ['Worst Fit', ['B5', 'B2', 'B5', null], [100, 83, 200, 300, 276]],
]

function run(name, capacities, requests) {
  const blocks = rows('B', capacities)
  const processes = rows('P', requests)
  const result = allocateMemory(name, blocks, processes)
  const { snapshots, allocations, finalBlocks } = result
  assert.equal(result.algorithm, name)
  assert.deepEqual(allocations.map(a => a.processId), ids(processes))
  assert.equal(snapshots.length, requests.length + 1)
  assert.equal(snapshots[0].success, null)
  for (const [i, state] of snapshots.entries()) {
    assert.equal(state.step, i)
    assert.deepEqual(ids(state.blocks), ids(blocks))
    const done = allocations.slice(0, i)
    const placed = done.filter(a => a.success)
    assert.deepEqual(state.allocated, placed.map(a => a.processId))
    assert.deepEqual(state.unallocated, done.filter(a => !a.success).map(a => a.processId))
    assert.deepEqual(state.pending, ids(processes.slice(i)))
    let used = 0
    let remaining = 0
    for (const [j, block] of state.blocks.entries()) {
      const assigned = placed.filter(a => a.blockId === block.id)
      assert.deepEqual(block.processes, assigned.map(a => a.processId))
      assert.equal(block.used, assigned.reduce((sum, a) => sum + a.requirement, 0))
      assert.equal(block.capacity, capacities[j])
      assert.equal(block.used + block.remaining, block.capacity)
      assert.ok(block.remaining >= 0)
      used += block.used
      remaining += block.remaining
    }
    assert.equal(used, placed.reduce((sum, a) => sum + a.requirement, 0))
    assert.equal(used + remaining, capacities.reduce((sum, size) => sum + size, 0))
    if (!i) continue
    const decision = allocations[i - 1]
    for (const key of Object.keys(decision)) assert.deepEqual(state[key], decision[key])
    assert.equal(state.requirement, requests[i - 1])
    const previous = snapshots[i - 1].blocks
    if (state.success) {
      assert.equal(state.before, previous.find(b => b.id === state.blockId).remaining)
      assert.equal(state.after, state.before - state.requirement)
      assert.equal(state.after, state.blocks.find(b => b.id === state.blockId).remaining)
    } else {
      assert.ok(previous.every(b => b.remaining < state.requirement))
      assert.deepEqual([state.blockId, state.before, state.after], [null, null, null])
      assert.deepEqual(state.blocks, previous)
    }
  }
  assert.deepEqual(finalBlocks, snapshots.at(-1).blocks)
  return result
}

for (const [name, expected, remaining] of examples) {
  test(name + ' example decisions, snapshots and final capacities', () => {
    const result = run(name, [100, 500, 200, 300, 600], [212, 417, 112, 426])
    assert.deepEqual(result.allocations.map(a => a.blockId), expected)
    assert.deepEqual(result.finalBlocks.map(b => b.remaining), remaining)
    assert.deepEqual(result.snapshots[1].examined, name === 'First Fit'
      ? ['B1', 'B2'] : ['B1', 'B2', 'B3', 'B4', 'B5'])
  })

  test(name + ' exact fit, reuse and exhaustion', () => {
    assert.equal(run(name, [7], [7]).finalBlocks[0].remaining, 0)
    assert.deepEqual(run(name, [7], [3, 4, 1]).finalBlocks[0].processes, ['P1', 'P2'])
  })

  test(name + ' skips oversized requests without splitting and resolves ties by order', () => {
    assert.deepEqual(run(name, [5, 5], [6, 5, 5]).allocations.map(a => a.blockId), [null, 'B1', 'B2'])
    assert.deepEqual(run(name, [1], [2, 3]).snapshots.at(-1).unallocated, ['P1', 'P2'])
  })

  test(name + ' maximum workload', () => {
    const sizes = Array(50).fill(1000000)
    assert.equal(run(name, sizes, sizes).snapshots.at(-1).allocated.length, 50)
  })

  test(name + ' preserves unsorted inputs and independent snapshots across repeated runs', () => {
    const blocks = [{ id: 'Z', size: '10' }, { id: 'A', size: '10' }]
    const processes = rows('P', [6, 1])
    const original = structuredClone([blocks, processes])
    const result = allocateMemory(name, blocks, processes)
    assert.deepEqual([blocks, processes], original)
    assert.deepEqual(result, allocateMemory(name, blocks, processes))
    assert.deepEqual(ids(result.finalBlocks), ['Z', 'A'])
    assert.equal(result.allocations[0].blockId, 'Z')
    result.snapshots[1].blocks[0].processes.push('changed')
    assert.deepEqual(result.snapshots[0].blocks[0].processes, [])
    assert.ok(!result.snapshots[2].blocks[0].processes.includes('changed'))
  })
}

test('Best Fit uses reduced capacity even when the original block was larger', () => {
  assert.equal(run('Best Fit', [10, 6], [7, 2]).allocations[1].blockId, 'B1')
})

test('Worst Fit rechecks free space after every placement', () => {
  assert.equal(run('Worst Fit', [10, 6], [7, 2]).allocations[1].blockId, 'B2')
})

test('rejects invalid lists, identifiers and sizes on either side', () => {
  const valid = rows('X', [1])
  const invalid = [null, {}, [], [null], [{ id: ' ', size: 2 }], [...valid, ...valid], rows('X', Array(51).fill(1))]
  for (const value of ['', 'a', '1e3', 0, -2, 1.2, NaN, Infinity, 1000001, true, null]) {
    invalid.push(rows('X', [value]))
  }
  for (const list of invalid) {
    assert.throws(() => allocateMemory('First Fit', list, valid))
    assert.throws(() => allocateMemory('First Fit', valid, list))
  }
})

test('rejects unsupported algorithms', () => {
  for (const name of ['Other', 'constructor', null]) {
    assert.throws(() => allocateMemory(name, rows('B', [1]), rows('P', [1])), /Unsupported/)
  }
})
