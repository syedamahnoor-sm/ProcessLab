import test from 'node:test'
import assert from 'node:assert/strict'
import { diskExample, diskPreview, initialDiskInputs, usesDirection, validateDiskInputs } from './diskInputs.js'

function check(changes) {
  return validateDiskInputs({ ...diskExample('FCFS'), ...changes })
}

test('example replaces the workload and matches the hand-counted distribution', () => {
  const config = diskExample('C-SCAN')
  const original = structuredClone(config)
  const result = validateDiskInputs(config)
  assert.equal(result.valid, true)
  assert.deepEqual(result.summary, {
    algorithm: 'C-SCAN', direction: 'right', minimum: 0, maximum: 199, total: 200,
    head: 53, count: 8, unique: 8, lowest: 14, highest: 183, below: 2, at: 0, above: 6,
  })
  assert.deepEqual(result.requests.map(row => row.cylinder), [98,183,37,122,14,124,65,67])
  assert.deepEqual(config, original)
})

test('reset returns fresh raw inputs and no invented queue counts', () => {
  const config = initialDiskInputs()
  assert.deepEqual(config, { algorithm: 'FCFS', queue: '', maximum: '199', head: '0', direction: 'right' })
  config.head = '123'
  const { summary, errors } = validateDiskInputs(initialDiskInputs())
  assert.ok(errors.queue)
  assert.equal(summary.head, 0)
  assert.equal(summary.count, null)
  assert.equal(summary.lowest, null)
})

test('mixed separators preserve positions, duplicates and both inclusive endpoints', () => {
  for (const queue of ['199,0,53,53', '199 0 53 53', ' 199,\n0 \t 53 , 53 ']) {
    const { requests, summary } = check({ queue })
    assert.deepEqual(requests, [
      { id: 'R1', cylinder: 199 }, { id: 'R2', cylinder: 0 },
      { id: 'R3', cylinder: 53 }, { id: 'R4', cylinder: 53 },
    ])
    assert.deepEqual([summary.unique, summary.at, summary.below, summary.above], [3,2,1,1])
  }
})

test('one request and the smallest and largest inclusive cylinder ranges', () => {
  for (const maximum of [1, 1000000]) {
    for (const head of [0, maximum]) {
      const { valid, summary } = check({ queue: String(head), maximum, head })
      assert.equal(valid, true)
      assert.equal(summary.total, maximum + 1)
      assert.equal(summary.at, 1)
      assert.equal(summary.count, 1)
    }
  }
})

test('100 duplicate requests are distinct and the 101st fails validation', () => {
  const queue = Array(100).fill(0).join(',')
  const result = check({ queue, head: '0' })
  assert.equal(result.requests.at(-1).id, 'R100')
  assert.equal(result.summary.at, 100)
  assert.equal(result.summary.unique, 1)
  assert.ok(check({ queue: queue + ',0' }).errors.queue)
})

test('reject missing comma values and malformed queues without partial results', () => {
  for (const queue of ['', '  ', '0,,1', '2,  ,3', ',4', '4,', '4, \n', '4;5', '0 1.2', null, [2]]) {
    const result = check({ queue })
    assert.ok(result.errors.queue)
    assert.equal(result.requests, null)
    assert.equal(result.summary.above, null)
  }
})

test('all numeric fields reject unsupported notation and non-integers', () => {
  for (const value of ['', ' ', '-1', '+1', '1.2', 'abc', '1e2', '0x1', 'Infinity', NaN, Infinity, 1.5, null, true]) {
    for (const field of ['queue', 'head', 'maximum']) {
      assert.ok(check({ [field]: value }).errors[field])
    }
  }
})

test('an invalid maximum withholds dependent values, shrinking a valid range flags both fields', () => {
  for (const maximum of [0, -1, 1000001]) {
    const { errors, summary } = check({ maximum })
    assert.ok(errors.maximum)
    assert.deepEqual([summary.total, summary.head, summary.count], [null, null, null])
  }
  const { errors, summary } = check({ maximum: '52' })
  assert.ok(errors.queue && errors.head)
  assert.equal(summary.total, 53)
  assert.equal(summary.count, null)
  const badHead = check({ head: 200 }).summary
  assert.deepEqual([badHead.count, badHead.head, badHead.at], [8, null, null])
})

test('only the three sweep algorithms require a recognized initial direction', () => {
  for (const algorithm of ['FCFS', 'SSTF']) {
    assert.equal(usesDirection(algorithm), false)
    assert.equal(check({ algorithm, direction: undefined }).valid, true)
    assert.equal(check({ algorithm, direction: 'left' }).summary.direction, null)
  }
  for (const algorithm of ['SCAN', 'C-SCAN', 'LOOK']) {
    for (const direction of ['left', 'right']) assert.equal(check({ algorithm, direction }).valid, true)
    for (const direction of [undefined, '', 'auto']) assert.ok(check({ algorithm, direction }).errors.direction)
  }
  for (const algorithm of ['C-LOOK', 'scan', '', undefined]) assert.ok(check({ algorithm }).errors.algorithm)
})

test('preview positions scale with the range and only coincident requests share a marker', () => {
  const { requests } = check({ queue: '1000000 0 250000 250000 250001', maximum: 1000000 })
  const before = structuredClone(requests)
  const preview = diskPreview(requests, 250000, 1000000)
  assert.equal(preview.headPosition, 25)
  assert.deepEqual(preview.ticks.map(t => t.position), [0, 50, 100])
  assert.deepEqual(preview.markers.map(m => m.count), [1,1,2,1])
  assert.deepEqual(preview.markers.slice(0, 3).map(m => m.position), [100,0,25])
  assert.ok(preview.markers[3].position > 25)
  assert.notEqual(preview.markers[2].lane, preview.markers[3].lane)
  assert.equal(preview.laneCount, 2)
  assert.deepEqual(requests, before)
  assert.deepEqual(diskPreview([], 1, 1).ticks.map(t => t.cylinder), [0,1])
})
