import test from 'node:test'
import assert from 'node:assert/strict'
import { allocateMemory } from './memoryAllocation.js'
import { memoryMetrics, compareMemory, memoryLeaders } from './memoryMetrics.js'

const rows = (prefix, sizes) => sizes.map((size, i) => ({ id: prefix + (i + 1), size }))
const blocks = rows('B', [100, 500, 200, 300, 600])
const processes = rows('P', [212, 417, 112, 426])
const names = ['First Fit', 'Best Fit', 'Worst Fit']
const run = (sizes, requests) => allocateMemory('First Fit', rows('B', sizes), rows('P', requests))

for (const [name, allocated, used, free, utilization, success, largest, external] of [
  ['First Fit', 3, 741, 959, 43.59, 75, 300, 68.72],
  ['Best Fit', 4, 1167, 533, 68.65, 100, 174, 67.35],
  ['Worst Fit', 3, 741, 959, 43.59, 75, 300, 68.72],
]) {
  test(name + ' final metrics agree with the hand-calculated example', () => {
    const result = allocateMemory(name, blocks, processes)
    const m = memoryMetrics(result)
    assert.deepEqual(m, memoryMetrics(result, result.snapshots.at(-1)))
    assert.deepEqual([m.total, m.requested, m.used, m.free], [1700, 1167, used, free])
    assert.deepEqual([m.allocated, m.unallocated, m.pending], [allocated, 4 - allocated, 0])
    assert.deepEqual([m.success, m.largest, m.regions, m.internal], [success, largest, 5, 0])
    assert.ok(Math.abs(m.utilization - utilization) < 0.005)
    assert.ok(Math.abs(m.external - external) < 0.005)
  })

  test(name + ' conserves memory and preserves all snapshots during inspection', () => {
    const result = allocateMemory(name, blocks, processes)
    const original = structuredClone(result)
    for (const state of result.snapshots) {
      const m = memoryMetrics(result, state)
      assert.equal(m.used + m.free, 1700)
      assert.equal(m.allocated + m.unallocated, state.step)
      assert.equal(m.pending, 4 - state.step)
      assert.equal(m.used, processes.filter(p => state.allocated.includes(p.id)).reduce((sum, p) => sum + p.size, 0))
      assert.equal(m.internal, 0)
    }
    assert.deepEqual(result, original)
  })
}

test('step zero has only pending requests and no final success rate', () => {
  const result = run([3, 1], [4, 2])
  assert.deepEqual(memoryMetrics(result, result.snapshots[0]), {
    total: 4, requested: 6, used: 0, free: 4, allocated: 0, unallocated: 0, pending: 2,
    largest: 3, regions: 2, external: 25, internal: 0, utilization: 0, success: null,
  })
})

test('a failed attempt changes counts without consuming space or failing pending requests', () => {
  const result = run([3, 2], [1, 3, 2])
  const m = memoryMetrics(result, result.snapshots[2])
  assert.deepEqual([m.allocated, m.unallocated, m.pending, m.success], [1, 1, 1, null])
  assert.deepEqual([m.used, m.free, m.utilization, m.external], [1, 4, 20, 50])
})

test('exact fits leave no free regions and yield finite percentages', () => {
  const m = memoryMetrics(run([5, 7], [5, 7]))
  assert.deepEqual([m.free, m.regions, m.largest, m.external, m.internal], [0, 0, 0, 0, 0])
  assert.equal(m.success, 100)
  assert.equal(m.utilization, 100)
})

test('all unallocated requests leave every block unused', () => {
  const m = memoryMetrics(run([2, 2], [3, 7]))
  assert.deepEqual([m.used, m.free, m.success, m.unallocated, m.utilization, m.external], [0, 4, 0, 2, 0, 50])
})

test('one remaining region has zero spread and percentages retain precision', () => {
  const m = memoryMetrics(run([1, 2], [1, 3, 3]))
  assert.deepEqual([m.largest, m.regions, m.external], [2, 1, 0])
  assert.ok(Math.abs(m.utilization - 100 / 3) < 1e-12)
  assert.ok(Math.abs(m.success - 100 / 3) < 1e-12)
})

test('maximum workloads keep exact totals across all strategies', () => {
  const sizes = Array(50).fill(1000000)
  for (const m of compareMemory(names, rows('B', sizes), rows('P', sizes))) {
    assert.deepEqual([m.total, m.requested, m.used, m.free, m.success], [50000000, 50000000, 50000000, 0, 100])
  }
})

test('comparison keeps the original workload and identifies different leaders by objective', () => {
  const original = structuredClone([blocks, processes])
  const comparison = compareMemory(names, blocks, processes)
  assert.deepEqual([blocks, processes], original)
  assert.deepEqual(comparison.map(row => row.used), [741, 1167, 741])
  for (const key of ['success', 'utilization', 'external']) {
    assert.deepEqual(memoryLeaders(comparison, key), ['Best Fit'])
  }
  assert.deepEqual(memoryLeaders(comparison, 'largest'), ['First Fit', 'Worst Fit'])
})

test('two selected algorithms can tie on every objective', () => {
  const pair = ['Worst Fit', 'First Fit']
  const comparison = compareMemory(pair, blocks, processes)
  for (const key of ['success', 'utilization', 'external', 'largest']) {
    assert.deepEqual(memoryLeaders(comparison, key), pair)
  }
})

test('comparison uses full precision even when displayed percentages match', () => {
  const comparison = compareMemory(['First Fit', 'Best Fit'], rows('B', [1000000, 1]), rows('P', [1, 1000000, 999999]))
  assert.deepEqual(comparison.map(row => row.utilization.toFixed(2)), ['100.00', '100.00'])
  assert.deepEqual(memoryLeaders(comparison, 'utilization'), ['Best Fit'])
})

test('invalid comparison selections and invalid workloads are rejected', () => {
  const incomplete = ['First Fit']
  incomplete.length = 2
  assert.throws(() => compareMemory(incomplete, blocks, processes), /Unsupported allocation algorithm/)
  for (const selection of [null, [], ['First Fit'], ['First Fit', 'First Fit'], ['Best Fit', 'Unknown']]) {
    assert.throws(() => compareMemory(selection, blocks, processes))
  }
  assert.throws(() => compareMemory(names, [], processes))
  assert.throws(() => compareMemory(names, blocks, rows('P', [0])))
})
