import test from 'node:test'
import assert from 'node:assert/strict'
import { resizeDeadlockInputs, validateDeadlockInputs } from './deadlockInputs.js'

const example = {
  processCount: 5, resourceCount: 3,
  allocation: [[0, 1, 0], [2, 0, 0], [3, 0, 2], [2, 1, 1], [0, 0, 2]],
  maximum: [[7, 5, 3], [3, 2, 2], [9, 0, 2], [2, 2, 2], [4, 3, 3]],
  available: [3, 3, 2],
}

const blank = (processes, resources) => resizeDeadlockInputs({}, processes, resources)

test('standard example yields the hand-calculated Need matrix and resource inventories', () => {
  const original = structuredClone(example)
  const result = validateDeadlockInputs(example)
  assert.equal(result.valid, true)
  assert.deepEqual(result.need, [[7, 4, 3], [1, 2, 2], [6, 0, 0], [0, 1, 1], [4, 3, 1]])
  assert.deepEqual(result.inventory, [
    { id: 'A', allocated: 7, available: 3, total: 10 },
    { id: 'B', allocated: 2, available: 3, total: 5 },
    { id: 'C', allocated: 5, available: 2, total: 7 },
  ])
  assert.deepEqual(example, original)
})

test('zero quantities and zero total capacity remain valid and visible', () => {
  const config = blank(1, 1)
  config.maximum[0][0] = '0'
  const result = validateDeadlockInputs(config)
  assert.equal(result.valid, true)
  assert.deepEqual(result.need, [[0]])
  assert.deepEqual(result.inventory, [{ id: 'A', allocated: 0, available: 0, total: 0 }])
})

test('one process can claim its entire capacity using digit strings', () => {
  const config = { ...blank(1, 2), allocation: [['2', '0']], maximum: [['5', '1']], available: ['3', '1'] }
  const result = validateDeadlockInputs(config)
  assert.equal(result.valid, true)
  assert.deepEqual(result.need, [[3, 1]])
  assert.deepEqual(result.inventory.map(row => row.total), [5, 1])
})

test('multiple claims can exceed total supply together even with zero available', () => {
  const config = { ...blank(2, 1), allocation: [[1], [1]], maximum: [[2], [2]] }
  const result = validateDeadlockInputs(config)
  assert.equal(result.valid, true)
  assert.deepEqual(result.need, [[1], [1]])
  assert.equal(result.inventory[0].total, 2)
})

test('maximum dimensions and per-cell quantities allow totals above the cell limit', () => {
  const config = blank(10, 6)
  for (const row of [...config.allocation, ...config.maximum, config.available]) row.fill(1000000)
  const result = validateDeadlockInputs(config)
  assert.equal(result.valid, true)
  assert.deepEqual(result.need, blank(10, 6).allocation)
  assert.deepEqual(result.inventory.map(row => row.id), ['A', 'B', 'C', 'D', 'E', 'F'])
  for (const row of result.inventory) {
    assert.equal(row.allocated, 10000000)
    assert.equal(row.total, 11000000)
  }
})

test('invalid counts fail validation and cannot allocate matrices', () => {
  for (const value of [0, -1, 1.5, NaN, Infinity, null, '3', 11]) {
    assert.equal(validateDeadlockInputs({ ...example, processCount: value }).valid, false)
    assert.throws(() => blank(value, 3), RangeError)
  }
  for (const value of [0, -1, 2.5, NaN, Infinity, null, '3', 7]) {
    assert.equal(validateDeadlockInputs({ ...example, resourceCount: value }).valid, false)
    assert.throws(() => blank(3, value), RangeError)
  }
})

test('missing, ragged, sparse and extra matrix rows and incorrect vector lengths are rejected', () => {
  assert.equal(validateDeadlockInputs(null).valid, false)
  for (const key of ['allocation', 'maximum']) {
    for (const matrix of [null, [], {}, [[1, 2]], [[1], [2, 3]], [null, [1, 2]], Array(2), [[1, 2, 3], [1, 2]]]) {
      assert.equal(validateDeadlockInputs({ ...blank(2, 2), [key]: matrix }).valid, false)
    }
  }
  for (const available of [undefined, null, '00', [1], [1, 2, 3], Array(2)]) {
    assert.equal(validateDeadlockInputs({ ...blank(2, 2), available }).valid, false)
  }
})

test('all editable quantities reject missing, unsupported and out-of-range values', () => {
  for (const value of ['', ' ', -1, '-1', 1.1, '1.0', 'a', '1e3', '0xA', '+2', '1,000', NaN, Infinity,
    1000001, '1000001', undefined, null, true, [], {}]) {
    for (const field of ['allocation', 'maximum', 'available']) {
      const config = blank(1, 1)
      if (field === 'available') config.available[0] = value
      else config[field][0][0] = value
      const result = validateDeadlockInputs(config)
      assert.equal(result.valid, false)
      assert.ok(result.errors[field === 'available' ? 'available-0' : field + '-0-0'])
    }
  }
})

test('allocation above maximum identifies the cell and never displays negative need', () => {
  const config = { ...blank(1, 1), allocation: [[2]], maximum: [[1]] }
  const result = validateDeadlockInputs(config)
  assert.equal(result.valid, false)
  assert.match(result.errors['maximum-0-0'], /P0, A/)
  assert.deepEqual(result.need, [[null]])
  assert.deepEqual(config.allocation, [[2]])
  assert.deepEqual(config.maximum, [[1]])
})

test('each claim is checked against its own resource capacity', () => {
  const result = validateDeadlockInputs({ ...blank(1, 2), maximum: [[1, 3]], available: [9, 2] })
  assert.equal(result.valid, false)
  assert.match(result.errors['maximum-0-1'], /P0, B.*capacity/)
  assert.deepEqual(result.need, [[1, null]])
})

test('invalid source values suppress only dependent calculations', () => {
  const config = structuredClone(example)
  config.allocation[0][1] = ''
  config.maximum[2][0] = 'x'
  config.available[2] = '1.5'
  const result = validateDeadlockInputs(config)
  assert.deepEqual(result.need[0], [7, null, 3])
  assert.deepEqual(result.need[2], [null, 0, 0])
  assert.deepEqual(result.inventory, [
    { id: 'A', allocated: 7, available: 3, total: 10 },
    { id: 'B', allocated: null, available: 3, total: null },
    { id: 'C', allocated: 5, available: null, total: null },
  ])
})

test('resizing preserves overlapping raw values and never recovers discarded entries', () => {
  const config = structuredClone(example)
  config.allocation[0][0] = ''
  const original = structuredClone(config)
  const small = resizeDeadlockInputs(config, 2, 2)
  assert.deepEqual(small.allocation, [['', 1], [2, 0]])
  assert.deepEqual(small.maximum, [[7, 5], [3, 2]])
  assert.deepEqual(small.available, [3, 3])
  const grown = resizeDeadlockInputs(small, 3, 3)
  assert.deepEqual(grown.allocation, [['', 1, 0], [2, 0, 0], [0, 0, 0]])
  assert.deepEqual(grown.maximum, [[7, 5, 0], [3, 2, 0], [0, 0, 0]])
  assert.deepEqual(grown.available, [3, 3, 0])
  grown.maximum[0][0] = 99
  assert.equal(small.maximum[0][0], 7)
  assert.deepEqual(config, original)
})
