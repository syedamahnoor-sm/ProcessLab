import test from 'node:test'
import assert from 'node:assert/strict'
import { runFIFO, runLRU, runOptimal, simulatePages } from './pageReplacement.js'

const example = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2]
// Hand trace in fixed frame order. A dash means an empty frame.
const traces = [
  ['FIFO', runFIFO, 'FFFFHFFFFFFHH', '7-- 70- 701 201 201 231 230 430 420 423 023 023 023', [3, 10, 7]],
  ['LRU', runLRU, 'FFFFHFHFFFFHH', '7-- 70- 701 201 201 203 203 403 402 432 032 032 032', [4, 9, 6]],
  ['Optimal', runOptimal, 'FFFFHFHFHHFHH', '7-- 70- 701 201 201 203 203 243 243 243 203 203 203', [6, 7, 4]],
]

function checkRun(result) {
  const { decisions, references, frameCount, snapshots } = result
  assert.equal(decisions.length, references.length)
  assert.equal(snapshots.length, references.length + 1)
  let frames = Array(frameCount).fill(null)
  assert.deepEqual(snapshots[0].frames, frames)
  let hits = 0
  let replacements = 0
  for (const [i, decision] of decisions.entries()) {
    const { page, frameIndex, hit, replaced, evicted, before, after } = decision
    assert.equal(decision.index, i)
    assert.equal(page, references[i])
    assert.deepEqual(before, frames)
    assert.equal(hit, before.includes(page))
    assert.equal(replaced, !hit && !before.includes(null))
    assert.equal(evicted, replaced ? before[frameIndex] : null)
    if (hit) {
      hits++
      assert.deepEqual(after, before)
    } else if (replaced) {
      replacements++
    } else {
      assert.equal(frameIndex, before.indexOf(null))
    }
    assert.equal(after.length, frameCount)
    assert.equal(after[frameIndex], page)
    assert.deepEqual(after, before.map((value, j) => j === frameIndex ? page : value))
    const resident = after.filter(value => value !== null)
    assert.equal(new Set(resident).size, resident.length)
    const state = snapshots[i + 1]
    assert.deepEqual(state.frames, after)
    assert.deepEqual([state.step, state.hits, state.faults, state.replacements], [i + 1, hits, i + 1 - hits, replacements])
    for (const key of ['index', 'page', 'hit', 'frameIndex', 'evicted', 'explanation']) assert.equal(state[key], decision[key])
    frames = after
  }
  assert.deepEqual(result.finalFrames, frames)
  assert.equal(result.hits, hits)
  assert.equal(result.hits + result.faults, references.length)
  assert.equal(result.replacements, replacements)
  assert.ok(replacements <= result.faults)
}

for (const [name, run, sequence, trace, counts] of traces) {
  test(name + ' matches every reference and frame of the example', () => {
    const result = run(example, 3)
    checkRun(result)
    assert.equal(result.algorithm, name)
    assert.deepEqual([result.hits, result.faults, result.replacements], counts)
    assert.equal(result.decisions.map(d => d.hit ? 'H' : 'F').join(''), sequence)
    assert.deepEqual(result.decisions.map(d => d.after),
      trace.split(' ').map(row => [...row].map(page => page === '-' ? null : Number(page))))
  })

  test(name + ' handles one frame, zero, repeated hits and unused frames', () => {
    assert.deepEqual(run([0], 3).finalFrames, [0, null, null])
    const one = run([0, 0, 0, 1], 1)
    checkRun(one)
    assert.equal(one.hits, 2)
    assert.equal(one.decisions[3].evicted, 0)
    for (const count of [3, 5]) {
      const result = run([2, 0, 1, 2], count)
      checkRun(result)
      assert.equal(result.replacements, 0)
    }
  })

  test(name + ' preserves inputs and independent frame history across repeated runs', () => {
    const input = Object.freeze([0, 2, 1, 0])
    const result = run(input, 2)
    assert.deepEqual(result, run(input, 2))
    assert.deepEqual(result.references, input)
    assert.notEqual(result.references, input)
    result.snapshots[2].frames[0] = 99
    assert.deepEqual(result.snapshots[1].frames, [0, null])
    assert.deepEqual(result.decisions[1].after, [0, 2])
    assert.ok(!result.snapshots[3].frames.includes(99))
  })

  test(name + ' handles 100 distinct pages and ten frames', () => {
    const result = run(Array.from({ length: 100 }, (_, i) => 9900 + i), 10)
    checkRun(result)
    assert.deepEqual([result.hits, result.faults, result.replacements], [0, 100, 90])
  })
}

test('hits update LRU recency but preserve FIFO load order', () => {
  const input = [0, 1, 0, 2]
  const fifo = runFIFO(input, 2)
  const lru = runLRU(input, 2)
  assert.deepEqual(fifo.snapshots[3].loadedAt, [0, 1])
  assert.deepEqual(lru.snapshots[3].lastAccess, [2, 1])
  assert.deepEqual(fifo.finalFrames, [2, 1])
  assert.deepEqual(lru.finalFrames, [0, 2])
})

test('Optimal uses farthest next reference and earliest frame for never-used ties', () => {
  const result = runOptimal([0, 1, 2, 0, 1], 2)
  assert.deepEqual(result.snapshots[3].nextUses, [3, 4])
  assert.equal(result.decisions[2].evicted, 1)
  assert.equal(runOptimal([0, 1, 2, 0], 2).decisions[2].evicted, 1)
  assert.equal(runOptimal([0, 1, 2], 2).decisions[2].evicted, 0)
})

test("FIFO reproduces Belady's anomaly", () => {
  const input = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5]
  assert.equal(runFIFO(input, 3).faults, 9)
  assert.equal(runFIFO(input, 4).faults, 10)
})

test('Optimal never exceeds FIFO or LRU faults across varied ordered workloads', () => {
  for (let n = 0; n < 729; n++) {
    const input = Array.from({ length: 6 }, (_, i) => Math.floor(n / 3 ** i) % 3)
    const faults = runOptimal(input, 2).faults
    assert.ok(faults <= runFIFO(input, 2).faults && faults <= runLRU(input, 2).faults)
  }
})

test('algorithm boundary rejects invalid input without coercion', () => {
  for (const refs of [null, [], '1', [null], ['0'], [NaN], [-1], [1.1], [10000], Array(101).fill(0)]) {
    assert.throws(() => runFIFO(refs, 1))
  }
  for (const count of ['1', null, 0, 1.5, 11]) assert.throws(() => runLRU([0], count))
  assert.throws(() => simulatePages('Unknown', [1], 1))
})
