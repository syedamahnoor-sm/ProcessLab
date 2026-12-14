import test from 'node:test'
import assert from 'node:assert/strict'
import { runFIFO, simulatePages } from './pageReplacement.js'
import { comparePages, pageLeaders, pageMetrics } from './pageMetrics.js'

const references = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2]
const names = ['FIFO', 'LRU', 'Optimal']
const objectives = ['hits', 'faults', 'replacements', 'hitRatio', 'faultRatio']

for (const [name, hits, faults, replacements, hitRatio, faultRatio, frames] of [
  ['FIFO', 3, 10, 7, 23.08, 76.92, [0, 2, 3]],
  ['LRU', 4, 9, 6, 30.77, 69.23, [0, 3, 2]],
  ['Optimal', 6, 7, 4, 46.15, 53.85, [2, 0, 3]],
]) {
  test(name + ' final metrics match the hand trace', () => {
    const result = simulatePages(name, references, 3)
    const m = pageMetrics(result)
    assert.equal(result.snapshots.length, 14)
    assert.deepEqual(result.finalFrames, frames)
    assert.deepEqual(m, pageMetrics(result, result.snapshots.at(-1)))
    assert.deepEqual([m.total, m.unique, m.frameCount, m.processed, m.pending], [13, 6, 3, 13, 0])
    assert.deepEqual([m.hits, m.faults, m.replacements, m.loads], [hits, faults, replacements, 3])
    assert.ok(Math.abs(m.hitRatio - hitRatio) < 0.005)
    assert.ok(Math.abs(m.faultRatio - faultRatio) < 0.005)
  })

  test(name + ' playback conserves counts and leaves final results and snapshots unchanged', () => {
    const result = simulatePages(name, references, 3)
    const original = structuredClone(result)
    const final = pageMetrics(result)
    for (const state of result.snapshots) {
      const m = pageMetrics(result, state)
      assert.equal(m.processed, state.step)
      assert.equal(m.hits + m.faults, m.processed)
      assert.equal(m.processed + m.pending, m.total)
      assert.equal(m.replacements + m.loads, m.faults)
      assert.equal(m.loads, Math.min(3, state.step))
      if (state.step) {
        assert.ok(Math.abs(m.hitRatio + m.faultRatio - 100) < 1e-12)
        assert.ok(Math.abs(m.hitRatio - 100 * state.hits / state.step) < 1e-12)
      }
      assert.deepEqual(pageMetrics(result), final)
    }
    assert.deepEqual(result, original)
  })
}

test('step zero has no outcomes and ratios are unavailable', () => {
  const result = runFIFO([0, 1], 1)
  assert.deepEqual(pageMetrics(result, result.snapshots[0]), {
    total: 2, unique: 2, frameCount: 1, processed: 0, pending: 2,
    hits: 0, faults: 0, loads: 0, replacements: 0, hitRatio: null, faultRatio: null,
  })
})

test('intermediate ratios exclude pending requests', () => {
  const result = runFIFO(references, 3)
  const m = pageMetrics(result, result.snapshots[5])
  assert.deepEqual([m.processed, m.pending, m.loads, m.replacements], [5, 8, 3, 1])
  assert.deepEqual([m.hitRatio, m.faultRatio], [20, 80])
})

test('one zero page is a load without a hit or eviction', () => {
  const m = pageMetrics(runFIFO([0], 1))
  assert.deepEqual([m.loads, m.replacements, m.hits, m.hitRatio, m.faultRatio], [1, 0, 0, 0, 100])
})

test('repeated requests retain fractional precision', () => {
  const m = pageMetrics(runFIFO([0, 0, 0], 1))
  assert.deepEqual([m.hits, m.loads, m.replacements, m.unique], [2, 1, 0, 1])
  assert.ok(Math.abs(m.hitRatio - 200 / 3) < 1e-12)
  assert.ok(Math.abs(m.faultRatio - 100 / 3) < 1e-12)
})

test('maximum workloads distinguish ten initial loads from ninety evictions', () => {
  for (const m of comparePages(names, Array.from({ length: 100 }, (_, i) => 9900 + i), 10)) {
    assert.deepEqual([m.total, m.unique, m.loads, m.replacements, m.hitRatio, m.faultRatio], [100, 100, 10, 90, 0, 100])
  }
})

test('three algorithms compare the same ordered input independently of the primary run', () => {
  const input = Object.freeze([...references])
  const primary = runFIFO(input, 3)
  const original = structuredClone(primary)
  const rows = comparePages(names, input, 3)
  assert.deepEqual(rows.map(row => row.id), names)
  assert.deepEqual(rows.map(row => [row.hits, row.faults, row.replacements]), [[3, 10, 7], [4, 9, 6], [6, 7, 4]])
  for (const key of objectives) assert.deepEqual(pageLeaders(rows, key), ['Optimal'])
  assert.deepEqual(primary, original)
  assert.deepEqual(input, references)
})

test('two strategies tie on all measures when no eviction is needed', () => {
  const pair = ['LRU', 'FIFO']
  const rows = comparePages(pair, [0, 1, 0, 1], 2)
  for (const key of objectives) assert.deepEqual(pageLeaders(rows, key), pair)
})

test('partial ties and close unrounded values are distinguished', () => {
  const rows = comparePages(names, [1, 2, 1, 3, 1], 2)
  assert.deepEqual(pageLeaders(rows, 'faults'), ['LRU', 'Optimal'])
  assert.deepEqual(pageLeaders([{ id: 'A', hitRatio: 3.001 }, { id: 'B', hitRatio: 3.002 }], 'hitRatio'), ['B'])
})

test('invalid comparisons reject missing, duplicate and unsupported choices or invalid workloads', () => {
  for (const selection of [null, [], ['FIFO'], ['FIFO', 'FIFO'], ['FIFO', 'Other'], [...names, 'Other']]) {
    assert.throws(() => comparePages(selection, references, 3))
  }
  assert.throws(() => comparePages(names, [], 3))
  assert.throws(() => comparePages(names, references, 11))
})
