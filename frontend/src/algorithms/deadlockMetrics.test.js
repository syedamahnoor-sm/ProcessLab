import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeSafety } from './bankersAlgorithm.js'
import { deadlockMetrics, processStatus, workSegments } from './deadlockMetrics.js'

function run(allocation, maximum, available) {
  return analyzeSafety({
    allocation, maximum, available,
    processCount: allocation.length, resourceCount: available.length,
  })
}

const example = run(
  [[0,1,0], [2,0,0], [3,0,2], [2,1,1], [0,0,2]],
  [[7,5,3], [3,2,2], [9,0,2], [2,2,2], [4,3,3]],
  [3,3,2],
)

test('current counts include deferred attempts and exclude both boundary snapshots', () => {
  const completed = [0,0,1,1,2,3,4,5,5]
  assert.equal(example.snapshots.length, completed.length)
  example.snapshots.forEach((snapshot, step) => {
    const evaluations = Math.min(step, 7)
    assert.deepEqual(deadlockMetrics(example, snapshot), {
      total: 5, completed: completed[step], unfinished: 5 - completed[step],
      progress: completed[step] * 20, pass: step === 0 ? 0 : step < 6 ? 1 : 2,
      evaluations, successful: completed[step], deferred: evaluations - completed[step],
    })
  })
})

test('backward navigation restores deferrals without leaking future completions', () => {
  const original = structuredClone(example)
  const final = deadlockMetrics(example)
  const states = example.snapshots.map(row => processStatus(example, row, 0))
  assert.deepEqual(states, ['Pending', 'Deferred', 'Deferred', 'Deferred', 'Deferred', 'Deferred',
    'Completed', 'Completed', 'Completed'])
  for (const row of [...example.snapshots].reverse()) {
    assert.equal(processStatus(example, row, 0), states[row.step])
    assert.deepEqual(deadlockMetrics(example), final)
    workSegments(example, row)
  }
  assert.deepEqual(example, original)
})

test('resource bars conserve each capacity across every evaluation and termination', () => {
  for (const snapshot of example.snapshots) {
    workSegments(example, snapshot).forEach((row, j) => {
      const held = example.allocation.reduce((sum, a, i) => snapshot.finish[i] ? sum : sum + a[j], 0)
      assert.equal(row.held, held)
      assert.equal(row.after + held, row.total)
      assert.equal(row.before + row.released, row.after)
      assert.equal(row.released, snapshot.released?.[j] ?? 0)
      assert.deepEqual(row.widths, [row.before, row.released, held].map(v => v / row.total * 100))
    })
  }
})

test('unsafe termination changes deferred labels without adding an evaluation', () => {
  const result = run([[1,0],[0,1]], [[1,1],[1,1]], [0,0])
  assert.equal(result.snapshots.length, 4)
  assert.equal(processStatus(result, result.snapshots[2], 0), 'Deferred')
  assert.equal(processStatus(result, result.snapshots[3], 0), 'Unfinished')
  assert.deepEqual(deadlockMetrics(result), {
    total: 2, completed: 0, unfinished: 2, progress: 0, pass: 1,
    evaluations: 2, successful: 0, deferred: 2,
  })
})

test('zero release still advances partial completion and retains fractional precision', () => {
  const result = run([[1,0],[0,1],[0,0]], [[1,1],[1,1],[0,0]], [0,0])
  assert.equal(result.snapshots.length, 7)
  assert.equal(deadlockMetrics(result, result.snapshots[3]).completed, 1)
  assert.deepEqual(deadlockMetrics(result), {
    total: 3, completed: 1, unfinished: 2, progress: 1 / 3 * 100, pass: 2,
    evaluations: 5, successful: 1, deferred: 4,
  })
})

test('empty resources have no fill and maximum capacity remains exact', () => {
  const zero = run([[0]], [[0]], [0])
  for (const row of zero.snapshots) assert.deepEqual(workSegments(zero, row)[0].widths, [0,0,0])
  const matrix = Array.from({ length: 10 }, () => Array(6).fill(1000000))
  const max = run(matrix, matrix, matrix[0])
  for (const row of workSegments(max, max.snapshots.at(-1))) {
    assert.equal(row.after, 11000000)
    assert.deepEqual(row.widths, [100,0,0])
  }
})

test('reverse dependency chain counts ten passes and 55 evaluations in 57 snapshots', () => {
  const rows = Array.from({ length: 10 }, () => [1])
  const chain = () => run(rows, rows.map((_, i) => [10 - i]), [0])
  const result = chain()
  assert.equal(result.snapshots.length, 57)
  assert.deepEqual(deadlockMetrics(result), {
    total: 10, completed: 10, unfinished: 0, progress: 100, pass: 10,
    evaluations: 55, successful: 10, deferred: 45,
  })
  assert.deepEqual(result, chain())
})
