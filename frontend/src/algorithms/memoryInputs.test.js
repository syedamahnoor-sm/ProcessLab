import test from 'node:test'
import assert from 'node:assert/strict'
import { checkMemoryRows } from './memoryInputs.js'

const rows = sizes => sizes.map((size, index) => ({ id: 'B' + (index + 1), size: String(size) }))

test('example capacity and demand are totaled independently', () => {
  assert.equal(checkMemoryRows(rows([100, 500, 200, 300, 600])).total, 1700)
  assert.equal(checkMemoryRows(rows([212, 417, 112, 426])).total, 1167)
})

test('invalid sizes flag their own row and suppress partial totals', () => {
  for (const size of ['', ' ', '0', '-1', '1.5', 'abc', '1e3', '1000001']) {
    const result = checkMemoryRows(rows([1, size]))
    assert.equal(result.errors[0], '')
    assert.ok(result.errors[1])
    assert.equal(result.total, null)
  }
})

test('empty, duplicate and excessive rows are rejected', () => {
  for (const input of [[], [...rows([1]), ...rows([2])], rows(Array(51).fill(1))]) {
    assert.ok(checkMemoryRows(input).error)
    assert.equal(checkMemoryRows(input).total, null)
  }
})

test('both size and count boundaries are inclusive', () => {
  assert.equal(checkMemoryRows(rows([1])).total, 1)
  assert.equal(checkMemoryRows(rows(Array(50).fill(1000000))).total, 50000000)
})
