import assert from 'node:assert/strict'
import test from 'node:test'
import { diskExample } from './diskInputs.js'
import { simulateDisk } from './diskScheduling.js'
import { compareDisks, diskMetrics, lowestMovement } from './diskMetrics.js'

const algorithms = ['FCFS', 'SSTF', 'SCAN', 'C-SCAN', 'LOOK']
const standard = diskExample('C-SCAN')

test('every C-SCAN snapshot uses serviced requests as denominator and preserves the trace', () => {
  const result = simulateDisk(standard)
  const original = structuredClone(result)
  const heads = [53,65,67,98,122,124,183,199,0,14,37]
  const cumulative = [0,12,14,45,69,71,130,146,345,359,382]
  const counts = [0,1,2,3,4,5,6,6,6,7,8]
  for (const snapshot of [...result.snapshots].reverse()) {
    const i = snapshot.step
    const completed = counts[i]
    assert.deepEqual(diskMetrics(result, snapshot), {
      head: heads[i], total: 8, completed, pending: 8 - completed,
      progress: completed / 8 * 100, events: i,
      distance: i ? cumulative[i] - cumulative[i-1] : 0, movement: cumulative[i],
      average: completed ? cumulative[i] / completed : null,
      boundary: i >= 7 ? 16 : 0, wrap: i >= 8 ? 199 : 0,
    })
  }
  assert.deepEqual(result, original)
})

test('travel before first service has no average, even after the wrap', () => {
  const result = simulateDisk({ ...standard, queue: '0' })
  assert.deepEqual(result.snapshots.map(s => diskMetrics(result, s).average), [null,null,null,345])
  assert.equal(result.snapshots.at(-1).distance, 0)
})

test('right and left comparison reuse one unmodified workload', () => {
  const original = structuredClone(standard)
  const right = compareDisks(algorithms, standard)
  const left = compareDisks(algorithms, { ...standard, direction: 'left' })
  assert.deepEqual(right.map(r => [r.total, r.average, r.head, r.events, r.boundary, r.wrap]), [
    [640,80,67,8,0,0], [236,29.5,183,8,0,0], [331,41.375,14,9,16,0],
    [382,47.75,37,10,16,199], [299,37.375,14,8,0,0],
  ])
  assert.deepEqual(left.map(r => r.total), [640,236,236,386,208])
  assert.deepEqual(lowestMovement(right, 'total'), ['SSTF'])
  assert.deepEqual(lowestMovement(left, 'average'), ['LOOK'])
  assert.deepEqual(compareDisks(algorithms.slice(0, 2), standard), right.slice(0, 2))
  assert.deepEqual(standard, original)
})

test('duplicate services retain identities and two lowest policies tie', () => {
  const config = { ...standard, queue: '50 50 20 80 50', head: 50, maximum: 99 }
  const result = simulateDisk(config)
  const rows = compareDisks(algorithms, config)
  assert.deepEqual(rows.map(r => r.total), [120,90,128,168,90])
  assert.deepEqual(lowestMovement(rows, 'average'), ['SSTF','LOOK'])
  assert.deepEqual(result.snapshots[3].completed, ['R1','R2','R5'])
  assert.equal(diskMetrics(result, result.snapshots[3]).progress, 60)
})

test('zero movement is a five-way tie with a real service at every step', () => {
  const config = { ...standard, queue: '25 25 25', head: 25, maximum: 99 }
  const rows = compareDisks(algorithms, config)
  assert.deepEqual(lowestMovement(rows, 'total'), algorithms)
  for (const row of rows) {
    assert.deepEqual([row.events,row.head,row.total,row.average,row.wrap,row.boundary], [3,25,0,0,0,0])
  }
})

test('comparison rejects invalid selections or workloads and ranks before rounding', () => {
  for (const names of [[], ['SCAN'], ['FCFS','FCFS'], ['LOOK','other']]) {
    assert.throws(() => compareDisks(names, standard), RangeError)
  }
  assert.throws(() => compareDisks(algorithms, { ...standard, queue: '1,,2' }), RangeError)
  const rows = [{ id: 'a', average: 1.2341 }, { id: 'b', average: 1.2342 }]
  assert.deepEqual(lowestMovement(rows, 'average'), ['a'])
})

test('all final metrics reconcile for a maximum queue including 102 C-SCAN events', () => {
  const config = { ...standard, maximum: 1000000, head: 500000,
    queue: Array.from({ length: 100 }, (_, i) => i * 10000).join(' ') }
  const rows = compareDisks(algorithms, config)
  assert.equal(rows[3].events, 102)
  assert.deepEqual(compareDisks(algorithms, config), rows)
  for (const row of rows) {
    const result = simulateDisk({ ...config, algorithm: row.id })
    const metrics = diskMetrics(result, result.snapshots.at(-1))
    assert.equal(metrics.progress, 100)
    assert.equal(metrics.pending, 0)
    assert.equal(metrics.movement, row.total)
    assert.equal(metrics.average, row.average)
    assert.equal(metrics.events, row.events)
    assert.equal(metrics.boundary, row.boundary)
    assert.equal(metrics.wrap, row.wrap)
  }
})
