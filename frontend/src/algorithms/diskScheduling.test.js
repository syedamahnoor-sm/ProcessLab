import assert from 'node:assert/strict'
import test from 'node:test'
import { diskExample } from './diskInputs.js'
import { simulateDisk } from './diskScheduling.js'

const policies = ['FCFS', 'SSTF', 'SCAN', 'C-SCAN', 'LOOK']

function run(algorithm, queue, head = 50, maximum = 99, direction = 'right') {
  const config = { algorithm, queue: queue.join(', '), head, maximum, direction }
  const original = { ...config }
  const result = simulateDisk(config)
  assert.deepEqual(config, original)
  return result
}

function verify(result, queue) {
  const { events, snapshots, path, maximum, initialHead } = result
  const pending = queue.map((_, i) => 'R' + (i + 1))
  const completed = []
  assert.equal(snapshots.length, events.length + 1)
  assert.equal(path.length, snapshots.length)
  assert.equal(path[0], initialHead)
  assert.equal(snapshots[0].type, 'initial')
  assert.equal(snapshots[0].distance, 0)
  let total = 0
  for (const [i, state] of snapshots.entries()) {
    if (i) {
      const event = events[i - 1]
      assert.equal(event.number, i)
      assert.equal(event.previous, path[i - 1])
      assert.equal(event.destination, path[i])
      assert.equal(event.distance, Math.abs(path[i] - path[i - 1]))
      total += event.distance
      assert.equal(event.cumulative, total)
      if (event.type === 'service') {
        const index = pending.indexOf(event.requestId)
        assert.ok(index >= 0)
        assert.equal(queue[Number(event.requestId.slice(1)) - 1], path[i])
        completed.push(pending.splice(index, 1)[0])
      } else {
        assert.equal(event.requestId, null)
        assert.ok(pending.length)
        assert.ok(event.distance > 0)
        assert.ok(path[i] === 0 || path[i] === maximum)
        if (event.type === 'wrap') assert.equal(event.distance, maximum)
      }
      assert.equal(state.type, event.type)
      assert.equal(state.requestId, event.requestId)
      assert.deepEqual(event.completed, completed)
      assert.deepEqual(event.pending, pending)
    }
    assert.equal(state.step, i)
    assert.equal(state.head, path[i])
    assert.ok(state.head >= 0 && state.head <= maximum)
    assert.equal(state.cumulative, total)
    assert.equal(state.completedCount, completed.length)
    assert.equal(state.remainingCount, pending.length)
    assert.deepEqual(state.completed, completed)
    assert.deepEqual(state.pending, pending)
    assert.deepEqual(state.path, path.slice(0, i + 1))
  }
  assert.equal(events.at(-1).type, 'service')
  assert.equal(pending.length, 0)
  assert.equal(result.totalMovement, total)
  assert.equal(result.averageMovement, total / queue.length)
  assert.equal(result.servicedCount, queue.length)
  assert.equal(result.remainingCount, 0)
  assert.equal(result.finalHead, path.at(-1))
  assert.deepEqual(result.servicedIds, completed)
  assert.deepEqual(result.serviceOrder.map(r => r.id), completed)
}

const traces = [
  ['FCFS', 'right', [53,98,183,37,122,14,124,65,67], [45,85,146,85,108,110,59,2], 640],
  ['SSTF', 'right', [53,65,67,37,14,98,122,124,183], [12,2,30,23,84,24,2,59], 236],
  ['SCAN', 'right', [53,65,67,98,122,124,183,199,37,14], [12,2,31,24,2,59,16,162,23], 331],
  ['C-SCAN', 'right', [53,65,67,98,122,124,183,199,0,14,37], [12,2,31,24,2,59,16,199,14,23], 382],
  ['LOOK', 'right', [53,65,67,98,122,124,183,37,14], [12,2,31,24,2,59,146,23], 299],
  ['SCAN', 'left', [53,37,14,0,65,67,98,122,124,183], [16,23,14,65,2,31,24,2,59], 236],
  ['C-SCAN', 'left', [53,37,14,0,199,183,124,122,98,67,65], [16,23,14,199,16,59,2,24,31,2], 386],
  ['LOOK', 'left', [53,37,14,65,67,98,122,124,183], [16,23,51,2,31,24,2,59], 208],
]

for (const [algorithm, direction, path, distances, total] of traces) {
  test(algorithm + ' ' + direction + ' matches the complete reference trace', () => {
    const result = simulateDisk({ ...diskExample(algorithm), direction })
    verify(result, [98,183,37,122,14,124,65,67])
    assert.deepEqual(result.path, path)
    assert.deepEqual(result.events.map(e => e.distance), distances)
    assert.equal(result.totalMovement, total)
    assert.equal(result.boundaryDistance, algorithm.includes('SCAN') ? direction === 'left' ? 14 : 16 : 0)
    assert.equal(result.wrapDistance, algorithm === 'C-SCAN' ? 199 : 0)
    assert.equal(result.reversals, ['SCAN', 'LOOK'].includes(algorithm) ? 1 : 0)
  })
}

test('duplicates and SSTF ties preserve original IDs and zero-distance service', () => {
  const queue = [50,50,20,80,50]
  for (const [i, policy] of policies.entries()) {
    const result = run(policy, queue)
    verify(result, queue)
    assert.equal(result.totalMovement, [120,90,128,168,90][i])
    assert.deepEqual(result.servicedIds, ['12345','12534','12543','12543','12543'][i].split('').map(n => 'R' + n))
    if (i < 2) assert.deepEqual(result, run(policy, queue, 50, 99, 'left'))
  }
  assert.match(run('SSTF', [60,40]).events[0].explanation, /tie between R1, R2/)
})

test('empty first sweep requires a SCAN boundary but LOOK turns immediately', () => {
  assert.deepEqual(run('SCAN', [10]).path, [50,99,10])
  assert.deepEqual(run('LOOK', [10]).path, [50,10])
  assert.deepEqual(run('C-SCAN', [10]).path, [50,99,0,10])
  for (const policy of policies) {
    assert.deepEqual(run(policy, [80]).path, [50,80])
    assert.deepEqual(run(policy, [50,50,50]).path, [50,50,50,50])
  }
})

test('wrap destination requests are serviced separately after a full wrap', () => {
  for (const direction of ['left', 'right']) {
    const start = direction === 'right' ? 1 : 0
    const end = 1 - start
    const result = run('C-SCAN', [end,start,end,start], start, 1, direction)
    assert.deepEqual(result.path, [start,start,start,end,end,end])
    assert.deepEqual(result.events.map(e => e.type), ['service','service','wrap','service','service'])
    assert.deepEqual(result.servicedIds, ['R2','R4','R1','R3'])
    assert.equal(result.totalMovement, 1)
    assert.deepEqual(run('SCAN', [end], start, 1, direction).path, [start,end])
  }
})

test('maximum queue and range preserve precise movement and independent snapshots', () => {
  const queue = Array.from({ length: 100 }, (_, i) => i % 2 ? 0 : 1000000)
  for (const policy of policies) {
    const result = run(policy, queue, 0, 1000000)
    verify(result, queue)
    if (policy === 'FCFS') assert.equal(result.totalMovement, 100000000)
    assert.deepEqual(result, run(policy, queue, 0, 1000000))
    const before = structuredClone(result.snapshots)
    result.events[0].pending.pop()
    result.events[0].completed.pop()
    result.path.pop()
    result.requests[0].cylinder = 1
    assert.deepEqual(result.snapshots, before)
    result.snapshots.at(-1).completed.pop()
    assert.deepEqual(result.snapshots.at(-2), before.at(-2))
  }
})

test('execution rejects invalid configuration at the algorithm boundary', () => {
  for (const change of [{ queue: '0,,1' }, { algorithm: 'C-LOOK' }, { head: '' }, { head: 200 },
    { direction: 'up' }, { maximum: 0 }, { queue: '1e2' }, { queue: Array(101).fill(1).join(',') }]) {
    assert.throws(() => simulateDisk({ ...diskExample('SCAN'), ...change }), RangeError)
  }
})

// Independent oracle: sort two fixed partitions for sweeps. Only SSTF
// searches the remaining input order again after each service.
function reference(policy, queue, head, maximum, direction) {
  const rows = queue.map((cylinder, index) => ({ cylinder, id: 'R' + (index + 1) }))
  const trace = []
  function serve(row) {
    trace.push(['service', row.cylinder, row.id])
  }
  if (policy === 'FCFS') {
    rows.forEach(serve)
  } else if (policy === 'SSTF') {
    while (rows.length) {
      let nearest = 0
      for (let i = 1; i < rows.length; i++) {
        if (Math.abs(rows[i].cylinder - head) < Math.abs(rows[nearest].cylinder - head)) nearest = i
      }
      head = rows[nearest].cylinder
      serve(rows.splice(nearest, 1)[0])
    }
  } else {
    const sign = direction === 'right' ? 1 : -1
    const first = rows.filter(r => sign * (r.cylinder - head) >= 0)
    const second = rows.filter(r => sign * (r.cylinder - head) < 0)
    first.sort((a, b) => sign * (a.cylinder - b.cylinder)).forEach(serve)
    if (second.length) {
      const boundary = sign === 1 ? maximum : 0
      if (policy !== 'LOOK' && (first.at(-1)?.cylinder ?? head) !== boundary) {
        trace.push(['boundary', boundary, null])
      }
      if (policy === 'C-SCAN') trace.push(['wrap', maximum - boundary, null])
      const nextSign = policy === 'C-SCAN' ? sign : -sign
      second.sort((a, b) => nextSign * (a.cylinder - b.cylinder)).forEach(serve)
    }
  }
  return trace
}

test('1,000 seeded queues match independent event traces for all five policies', () => {
  let seed = 1901
  function random(limit) {
    seed = seed * 16807 % 2147483647
    return Math.floor(seed / 2147483647 * limit)
  }
  for (let i = 0; i < 1000; i++) {
    const direction = i % 2 ? 'left' : 'right'
    const maximum = i % 17 === 0 ? 1000000 : 2 + random(250)
    const head = random(maximum + 1)
    const queue = Array.from({ length: i % 47 === 0 ? 100 : 1 + random(20) }, () => random(maximum + 1))
    if (i % 5 === 0) queue[0] = head
    if (i % 5 === 1) queue.splice(0, 2, 0, maximum)
    if (i % 5 === 2) queue.splice(0, 2, head, head)
    if (i % 5 === 3 && head > 0 && head < maximum) queue.splice(0, 2, head + 1, head - 1)
    if (i % 5 === 4) queue.fill(direction === 'right' ? 0 : maximum)
    for (const policy of policies) {
      const result = run(policy, queue, head, maximum, direction)
      const expected = reference(policy, queue, head, maximum, direction)
      assert.deepEqual(result.events.map(e => [e.type, e.destination, e.requestId]), expected, policy + ' case ' + i)
      const total = expected.reduce((sum, row, j) =>
        sum + Math.abs(row[1] - (j ? expected[j - 1][1] : head)), 0)
      assert.equal(result.totalMovement, total)
      verify(result, queue)
    }
  }
})
