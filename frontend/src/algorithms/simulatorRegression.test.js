import test from 'node:test'
import assert from 'node:assert/strict'
import { allocateMemory } from './memoryAllocation.js'
import { memoryMetrics } from './memoryMetrics.js'
import { simulatePages } from './pageReplacement.js'
import { pageMetrics } from './pageMetrics.js'

// Each workload has its own seed so a failing case can be run in isolation.
function generator(seed) {
  seed = (seed * 16807) % 2147483647
  return limit => {
    seed = (seed * 16807) % 2147483647
    return Math.floor(seed / 2147483647 * limit)
  }
}

function memoryWorkload(seed) {
  const random = generator(seed)
  const blocks = Array.from({ length: 1 + random(9) }, () => 1 + random(32))
  const requests = Array.from({ length: 1 + random(15) }, () => 1 + random(40))
  if (seed === 1000) return [Array(50).fill(1000000), Array(50).fill(1000000)]
  switch (seed % 8) {
    case 0: return [[blocks[0]], [blocks[0]]]
    case 1: return [blocks, [1000000, blocks[0], ...requests]]
    case 2: return [blocks.map(() => blocks[0]), [1, ...requests]]
    case 3: return [[32], [1, 2, 29, ...requests]]
    default: return [blocks, requests]
  }
}

// Rank feasible placements by space left after the request. Only candidates are sorted.
function referenceMemory(name, capacities, requests) {
  const free = [...capacities]
  return requests.map(size => {
    const candidates = free.map((space, index) => ({ index, left: space - size }))
      .filter(option => option.left >= 0)
    if (name === 'Best Fit') candidates.sort((a, b) => a.left - b.left || a.index - b.index)
    if (name === 'Worst Fit') candidates.sort((a, b) => b.left - a.left || a.index - b.index)
    const chosen = candidates[0]
    if (chosen) free[chosen.index] = chosen.left
    return { index: chosen?.index, remaining: [...free] }
  })
}

function rows(prefix, sizes) {
  return Object.freeze(sizes.map((size, i) => Object.freeze({ id: prefix + (sizes.length - i), size })))
}

const sum = values => values.reduce((total, value) => total + value, 0)

function distinctWorkloads(generate) {
  const workloads = new Map()
  const seen = new Set()
  for (let seed = 1; seed <= 5000 && workloads.size < 1000; seed++) {
    const input = generate(seed)
    const key = JSON.stringify(input)
    if (seen.has(key)) continue
    seen.add(key)
    workloads.set(seed, input)
  }
  assert.equal(workloads.size, 1000)
  return workloads
}

test('1,000 seeded memory workloads match independent placement and accounting traces', () => {
  for (const [seed, [capacities, requests]] of distinctWorkloads(memoryWorkload)) {
    const blocks = rows('B', capacities)
    const processes = rows('P', requests)
    for (const name of ['First Fit', 'Best Fit', 'Worst Fit']) {
      const expected = referenceMemory(name, capacities, requests)
      const result = allocateMemory(name, blocks, processes)
      const placements = blocks.map(() => [])
      let used = 0
      let count = 0
      assert.equal(result.allocations.length, requests.length)
      assert.equal(result.snapshots.length, requests.length + 1)
      assert.deepEqual(result.snapshots[0].blocks.map(b => b.remaining), capacities)
      for (const [i, { index, remaining }] of expected.entries()) {
        const label = name + ' seed ' + seed + ' request ' + i
        const decision = result.allocations[i]
        const state = result.snapshots[i + 1]
        const id = blocks[index]?.id ?? null
        if (id !== null) {
          placements[index].push(processes[i].id)
          used += requests[i]
          count++
        }
        assert.equal(decision.blockId, id, label)
        assert.equal(decision.success, id !== null, label)
        assert.equal(decision.processId, processes[i].id, label)
        assert.equal(state.blockId, id, label)
        assert.deepEqual(state.blocks.map(b => b.remaining), remaining, label)
        assert.deepEqual(state.blocks.map(b => b.processes), placements, label)
        assert.equal(state.allocated.length, count, label)
        assert.equal(state.unallocated.length, i + 1 - count, label)
        for (const [j, block] of state.blocks.entries()) {
          assert.equal(block.id, blocks[j].id, label)
          assert.ok(block.remaining >= 0, label)
          assert.equal(block.used + block.remaining, capacities[j], label)
        }
      }
      const final = result.snapshots.at(-1)
      assert.deepEqual(result.finalBlocks, final.blocks)
      const m = memoryMetrics(result)
      const free = sum(capacities) - used
      const largest = Math.max(...expected.at(-1).remaining)
      assert.equal(m.used, used)
      assert.equal(m.free, free)
      assert.equal(m.allocated + m.unallocated, requests.length)
      assert.equal(m.success, count / requests.length * 100)
      assert.equal(m.utilization, used / sum(capacities) * 100)
      assert.equal(m.internal, 0)
      assert.ok(Math.abs(m.external - (free ? 100 * (free - largest) / free : 0)) < 1e-10)
    }
  }
})

function pageWorkload(seed) {
  const random = generator(seed)
  if (seed === 1000) return [Array.from({ length: 100 }, (_, i) => 9999 - i), 10]
  const frames = 1 + seed % 10
  const range = 1 + random(18)
  const refs = Array.from({ length: 1 + random(55) }, () => random(range))
  refs[0] = 0
  return [refs, frames]
}

// FIFO and LRU keep page queues. Optimal scans the suffix, crossing off pages
// on first use until only the last needed page or never-used pages remain.
function referencePages(name, refs, count) {
  const frames = Array(count).fill(null)
  const queue = []
  return refs.map((page, i) => {
    const hit = frames.includes(page)
    let evicted = null
    if (!hit) {
      if (!frames.includes(null)) {
        if (name === 'Optimal') {
          const candidates = new Set(frames)
          for (const future of refs.slice(i + 1)) {
            if (candidates.size === 1) break
            candidates.delete(future)
          }
          evicted = candidates.values().next().value
        } else {
          evicted = queue.shift()
        }
      }
      frames[frames.indexOf(evicted)] = page
    }
    if (name === 'LRU' && hit) queue.splice(queue.indexOf(page), 1)
    if (name !== 'Optimal' && (!hit || name === 'LRU')) queue.push(page)
    return { hit, evicted, frames: [...frames] }
  })
}

test('1,000 seeded reference strings match independent page queues and future scans', () => {
  for (const [seed, [refs, count]] of distinctWorkloads(pageWorkload)) {
    Object.freeze(refs)
    for (const name of ['FIFO', 'LRU', 'Optimal']) {
      const result = simulatePages(name, refs, count)
      const expected = referencePages(name, refs, count)
      assert.deepEqual(result.snapshots[0].frames, Array(count).fill(null))
      assert.equal(result.snapshots.length, refs.length + 1)
      let hits = 0
      let replacements = 0
      for (const [i, { hit, evicted, frames }] of expected.entries()) {
        const label = name + ' seed ' + seed + ' reference ' + i
        const decision = result.decisions[i]
        const state = result.snapshots[i + 1]
        if (hit) hits++
        if (evicted !== null) replacements++
        assert.equal(decision.hit, hit, label)
        assert.equal(decision.evicted, evicted, label)
        assert.equal(decision.replaced, evicted !== null, label)
        assert.equal(decision.frameIndex, frames.indexOf(refs[i]), label)
        assert.deepEqual(decision.after, frames, label)
        assert.deepEqual(state.frames, frames, label)
        const resident = frames.filter(value => value !== null)
        assert.equal(resident.length, new Set(resident).size, label)
        const m = pageMetrics(result, state)
        assert.equal(m.hits, hits, label)
        assert.equal(m.faults, i + 1 - hits, label)
        assert.equal(m.replacements, replacements, label)
        assert.equal(m.loads, resident.length, label)
        assert.equal(m.pending, refs.length - i - 1, label)
        assert.equal(m.hitRatio, hits / (i + 1) * 100, label)
        assert.equal(m.faultRatio, (i + 1 - hits) / (i + 1) * 100, label)
      }
      assert.deepEqual(pageMetrics(result), pageMetrics(result, result.snapshots.at(-1)))
      assert.deepEqual(result.finalFrames, expected.at(-1).frames)
    }
  }
})

// Explore every possible eviction, without prescribing a replacement policy.
function minimumFaults(refs, count, position = 0, resident = []) {
  if (position === refs.length) return 0
  const page = refs[position]
  const next = pages => minimumFaults(refs, count, position + 1, pages)
  if (resident.includes(page)) return next(resident)
  if (resident.length < count) return 1 + next([...resident, page])
  return 1 + Math.min(...resident.map((_, i) => next(resident.with(i, page))))
}

test('Optimal reaches the exhaustive minimum for every length-six string over four pages', () => {
  for (let n = 0; n < 4 ** 6; n++) {
    const refs = [...n.toString(4).padStart(6, '0')].map(Number)
    for (const count of [2, 3]) {
      assert.equal(simulatePages('Optimal', refs, count).faults, minimumFaults(refs, count),
        refs.join(',') + ' with ' + count + ' frames')
    }
  }
})
