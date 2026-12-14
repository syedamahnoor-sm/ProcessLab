import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeSafety } from './bankersAlgorithm.js'

function input(allocation, maximum, available) {
  return { processCount: allocation.length, resourceCount: available.length, allocation, maximum, available }
}

const example = input(
  [[0, 1, 0], [2, 0, 0], [3, 0, 2], [2, 1, 1], [0, 0, 2]],
  [[7, 5, 3], [3, 2, 2], [9, 0, 2], [2, 2, 2], [4, 3, 3]],
  [3, 3, 2],
)

// Replay against the original claims, including each deferred evaluation.
function verify(config) {
  const original = structuredClone(config)
  const run = analyzeSafety(config)
  assert.deepEqual(config, original)
  const { allocation, maximum, available } = original
  const work = available.map(Number)
  const finish = allocation.map(() => false)
  const order = []
  const total = work.map((v, j) => allocation.reduce((s, row) => s + Number(row[j]), v))
  const fits = i => maximum[i].every((claim, j) => claim <= work[j] + Number(allocation[i][j]))
  const { snapshots, evaluations } = run
  assert.equal(snapshots.length, evaluations.length + 2)
  assert.equal(snapshots[0].type, 'initial')
  assert.deepEqual(snapshots[0].workAfter, work)
  assert.deepEqual(snapshots[0].finish, finish)
  for (const [k, row] of evaluations.entries()) {
    const i = Number(row.processId.slice(1))
    assert.equal(row.step, k + 1)
    assert.deepEqual(row, snapshots[k + 1])
    assert.equal(finish[i], false)
    assert.deepEqual(row.workBefore, work)
    assert.equal(row.eligible, fits(i))
    if (row.eligible) {
      assert.deepEqual(row.released, allocation[i].map(Number))
      work.forEach((v, j) => { work[j] = v + Number(allocation[i][j]) })
      finish[i] = true
      order.push('P' + i)
    } else {
      assert.equal(row.released, null)
    }
    assert.deepEqual(row.workAfter, work)
    assert.deepEqual(row.finish, finish)
    assert.deepEqual(row.completionSequence, order)
    work.forEach((v, j) => {
      assert.ok(v >= row.workBefore[j] && v >= 0 && v <= total[j])
      const held = allocation.reduce((s, a, p) => finish[p] ? s : s + Number(a[j]), 0)
      assert.equal(v + held, total[j])
    })
  }
  assert.equal(run.safe, finish.every(Boolean))
  assert.deepEqual(run.safeSequence, run.safe ? order : null)
  assert.deepEqual(run.completionSequence, order)
  assert.deepEqual(run.finalFinish, finish)
  assert.deepEqual(run.finalWork, work)
  assert.equal(run.unfinished.length + order.length, allocation.length)
  finish.forEach((done, i) => assert.ok(done || !fits(i)))
  assert.equal(snapshots.at(-1).type, 'final')
  assert.equal(snapshots.at(-1).safe, run.safe)
  assert.deepEqual(snapshots.at(-1).workAfter, work)
  run.resources.forEach((r, j) => assert.equal(r.work + r.held, total[j]))
  return run
}

test('complete ascending passes reproduce all seven evaluations and releases', () => {
  const run = verify(example)
  assert.deepEqual(run.safeSequence, ['P1', 'P3', 'P4', 'P0', 'P2'])
  assert.deepEqual(run.need, [[7,4,3], [1,2,2], [6,0,0], [0,1,1], [4,3,1]])
  assert.deepEqual(run.resources.map(r => r.total), [10,5,7])
  assert.deepEqual(run.evaluations.map(e => [e.pass, e.processId, e.released, e.workAfter]), [
    [1, 'P0', null, [3,3,2]],
    [1, 'P1', [2,0,0], [5,3,2]],
    [1, 'P2', null, [5,3,2]],
    [1, 'P3', [2,1,1], [7,4,3]],
    [1, 'P4', [0,0,2], [7,4,5]],
    [2, 'P0', [0,1,0], [7,5,5]],
    [2, 'P2', [3,0,2], [10,5,7]],
  ])
  assert.deepEqual(run.evaluations[0].shortfalls.map(g => g.shortfall), [4,1,1])
  assert.deepEqual(run, analyzeSafety(example))
})

test('unsafe claims leave two independent shortages after one pass', () => {
  const run = verify(input([[1,0],[0,1]], [[1,1],[1,1]], [0,0]))
  assert.equal(run.safe, false)
  assert.deepEqual(run.completionSequence, [])
  assert.equal(run.evaluations.length, 2)
  assert.deepEqual(run.unfinished, [
    { processId: 'P0', need: [0,1], shortfalls: [{ resource: 'B', required: 1, available: 0, shortfall: 1 }] },
    { processId: 'P1', need: [1,0], shortfalls: [{ resource: 'A', required: 1, available: 0, shortfall: 1 }] },
  ])
})

test('a zero release still earns another pass before unsafe termination', () => {
  const run = verify(input([[1,0],[0,1],[0,0]], [[1,1],[1,1],[0,0]], [0,0]))
  assert.equal(run.safeSequence, null)
  assert.deepEqual(run.completionSequence, ['P2'])
  assert.deepEqual(run.finalFinish, [false,false,true])
  assert.deepEqual(run.evaluations.map(e => e.pass), [1,1,1,2,2])
})

test('exact equality, zero capacity and competing claims preserve ascending priority', () => {
  assert.deepEqual(verify(input([['0']], [['3']], ['3'])).safeSequence, ['P0'])
  assert.deepEqual(verify(input([[0],[0]], [[0],[0]], [0])).safeSequence, ['P0','P1'])
  assert.deepEqual(verify(input([[1],[1]], [[2],[2]], [1])).safeSequence, ['P0','P1'])
})

test('maximum inputs and a ten-pass reverse dependency chain', () => {
  const rows = Array.from({ length: 10 }, () => Array(6).fill(1000000))
  assert.deepEqual(verify(input(rows, rows, rows[0])).finalWork, Array(6).fill(11000000))
  const chain = verify(input(rows.map(() => [1]), rows.map((_, i) => [10-i]), [0]))
  assert.equal(chain.evaluations.length, 55)
  assert.equal(chain.safe, true)
})

test('invalid dimensions, units and inconsistent claims fail before analysis', () => {
  for (const value of ['', -1, 1.2, NaN, Infinity, '1e2', 1000001]) {
    assert.throws(() => analyzeSafety(input([[0]], [[0]], [value])), RangeError)
  }
  for (const config of [input([[1,2]], [[1]], [0]), input([[2]], [[1]], [0]), input([[0]], [[1]], [0])]) {
    assert.throws(() => analyzeSafety(config), RangeError)
  }
})

test('snapshots and input copies survive edits to nested results', () => {
  const copy = structuredClone(example)
  const run = verify(copy)
  const before = structuredClone(run.snapshots)
  copy.allocation[1][0] = 99
  assert.equal(run.allocation[1][0], 2)
  run.evaluations[0].shortfalls[0].required = 99
  run.finalFinish[0] = false
  run.finalWork[0] = 0
  run.allocation[1][0] = 0
  assert.deepEqual(run.snapshots, before)
  run.snapshots[2].finish[1] = false
  assert.deepEqual(run.snapshots[3].finish, before[3].finish)
})

// Explore every feasible order. A process can finish if all other still-held
// allocations leave enough of the total supply for its full maximum claim.
function countOrders({ allocation, maximum, available }) {
  const capacity = available.map((v, j) => v + allocation.reduce((s, row) => s + row[j], 0))
  function search(remaining) {
    if (!remaining.length) return 1
    let count = 0
    for (const i of remaining) {
      const others = remaining.filter(p => p !== i)
      const possible = maximum[i].every((claim, j) =>
        others.reduce((sum, p) => sum + allocation[p][j], claim) <= capacity[j])
      if (possible) count += search(others)
    }
    return count
  }
  return search(allocation.map((_, i) => i))
}

test('1,000 distinct seeded workloads agree with exhaustive order search', t => {
  let seed = 1616
  function random(limit) {
    seed = seed * 16807 % 2147483647
    return Math.floor(seed / 2147483647 * limit)
  }
  const seen = new Set()
  const stats = { safe: 0, unsafe: 0, multiple: 0, partial: 0, retrySuccess: 0 }
  while (seen.size < 1000) {
    const n = 1 + random(5)
    const available = Array.from({ length: 1 + random(3) }, () => random(3))
    const allocation = Array.from({ length: n }, () => available.map(() => random(4)))
    const totals = available.map((v, j) => allocation.reduce((sum, a) => sum + a[j], v))
    const maximum = allocation.map(row => row.map((v, j) => v + random(totals[j] - v + 1)))
    const config = input(allocation, maximum, available)
    const key = JSON.stringify(config)
    if (seen.has(key)) continue
    seen.add(key)
    const count = countOrders(config)
    const run = verify(config)
    assert.equal(run.safe, count > 0, key)
    stats[run.safe ? 'safe' : 'unsafe']++
    if (count > 1) stats.multiple++
    if (!count && run.completionSequence.length) stats.partial++
    if (run.evaluations.some(e => e.pass > 1 && e.eligible)) stats.retrySuccess++
  }
  assert.ok(Object.values(stats).every(n => n > 0))
  t.diagnostic(JSON.stringify(stats))
})
