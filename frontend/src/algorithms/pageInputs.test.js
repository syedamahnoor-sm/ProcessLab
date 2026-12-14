import test from 'node:test'
import assert from 'node:assert/strict'
import { parsePageInputs } from './pageInputs.js'

test('commas and whitespace preserve reference order, zero and duplicates', () => {
  for (const text of ['7,0,1,0', ' 7  0\t1\n0 ', '7, 0 1 , 0']) {
    const input = parsePageInputs('FIFO', text, ' 3 ')
    assert.deepEqual(input.references, [7, 0, 1, 0])
    assert.equal(input.frameCount, 3)
    assert.ok(!Object.values(input.errors).some(Boolean))
  }
})

test('missing values and malformed tokens invalidate the entire sequence', () => {
  for (const text of ['', '  ', ',1', '2,', '1,,3', '1, \n,3', '1;2', '1 2a', '-1', '+2', '3.0', '1e3', '0xA', '10000']) {
    assert.ok(parsePageInputs('LRU', text, '1').errors.references, text)
  }
})

test('reference and frame boundaries are inclusive', () => {
  const text = Array(100).fill(9999).join(' ')
  assert.ok(!parsePageInputs('Optimal', text, '10').errors.references)
  assert.ok(parsePageInputs('Optimal', text + ' 0', '1').errors.references)
  for (const frames of ['1', '10']) assert.ok(!parsePageInputs('FIFO', '0', frames).errors.frames)
})

test('invalid frame strings and unsupported algorithms fail validation', () => {
  for (const frames of ['', ' ', '0', '-1', '11', '1.0', '1e0', '0x2', 'a', '2 3']) {
    assert.ok(parsePageInputs('FIFO', '0', frames).errors.frames)
  }
  assert.ok(parsePageInputs('Random', '1', '3').errors.algorithm)
})
