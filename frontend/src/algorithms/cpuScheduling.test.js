import assert from 'node:assert/strict'
import test from 'node:test'
import { cpuSchedulers, fcfs, sjf, srtf, roundRobin, priorityScheduling } from './cpuScheduling.js'

const process = (id, arrivalTime, burstTime, priority = 0) => ({ id, arrivalTime, burstTime, priority })
const example = [process('P1', 0, 5, 2), process('P2', 1, 3, 1), process('P3', 3, 4, 3)]

const expectedExample = {
  FCFS: [['P1', 0, 5], ['P2', 5, 8], ['P3', 8, 12]],
  SJF: [['P1', 0, 5], ['P2', 5, 8], ['P3', 8, 12]],
  SRTF: [['P1', 0, 1], ['P2', 1, 4], ['P1', 4, 8], ['P3', 8, 12]],
  'Round Robin': [['P1', 0, 2], ['P2', 2, 4], ['P1', 4, 6], ['P3', 6, 8], ['P2', 8, 9], ['P1', 9, 10], ['P3', 10, 12]],
  'Priority Scheduling': [['P1', 0, 5], ['P2', 5, 8], ['P3', 8, 12]],
}

function assertTimeline(result, expected) {
  assert.deepEqual(result.timeline.map(({ processId, startTime, endTime }) => [processId, startTime, endTime]), expected)
}

function assertInvariants(schedule, input, quantum) {
  const copy = structuredClone(input)
  const frozenInput = Object.freeze(input.map((job) => Object.freeze({ ...job })))
  const result = schedule(frozenInput, quantum)
  assert.deepEqual(frozenInput, copy)
  assert.deepEqual(result.processes, copy)
  assert.notStrictEqual(result.processes[0], frozenInput[0])
  assert.deepEqual(schedule(frozenInput, quantum), result)
  assert.equal(result.completion.length, input.length)
  assert.equal(new Set(result.completion.map(({ id }) => id)).size, input.length)

  const remaining = Object.fromEntries(input.map(({ id, burstTime }) => [id, burstTime]))
  let time = 0
  for (const [index, { processId, startTime, endTime }] of result.timeline.entries()) {
    assert.equal(startTime, time, 'Timeline must be contiguous')
    assert.ok(endTime > startTime, 'Each segment must have positive duration')
    const step = result.steps[index]
    assert.equal(step.time, startTime)
    assert.equal(step.runningProcessId, processId === 'IDLE' ? null : processId)
    assert.deepEqual(step.remainingBurstTimes, remaining)
    assert.deepEqual(step.completedProcesses, input.filter(({ id }) => remaining[id] === 0).map(({ id }) => id))
    const ready = input.filter(({ id, arrivalTime }) => id !== processId && remaining[id] > 0 && arrivalTime <= time)
    assert.deepEqual([...step.readyQueue].sort(), ready.map(({ id }) => id).sort())
    assert.ok(step.explanation.length > 0)

    if (processId === 'IDLE') {
      assert.equal(ready.length, 0, 'CPU must not idle with work ready')
      assert.equal(endTime, Math.min(...input.filter(({ arrivalTime }) => arrivalTime > time).map(({ arrivalTime }) => arrivalTime)))
    } else {
      assert.ok(startTime >= input.find(({ id }) => id === processId).arrivalTime)
      remaining[processId] -= endTime - startTime
      assert.ok(remaining[processId] >= 0, 'A completed process must never execute again')
    }
    time = endTime
  }
  assert.equal(result.totalTime, time)
  assert.equal(result.steps.length, result.timeline.length + 1)
  assert.equal(result.steps.at(-1).time, time)
  assert.equal(result.steps.at(-1).runningProcessId, null)
  assert.deepEqual(result.steps.at(-1).readyQueue, [])
  assert.deepEqual(result.steps.at(-1).completedProcesses, input.map(({ id }) => id))

  for (const { id, arrivalTime, burstTime } of input) {
    const segments = result.timeline.filter(({ processId }) => processId === id)
    assert.equal(remaining[id], 0)
    assert.deepEqual(result.completion.find((job) => job.id === id), {
      id, arrivalTime, burstTime,
      firstExecutionTime: segments[0].startTime,
      completionTime: segments.at(-1).endTime,
    })
  }
  return result
}

for (const [name, schedule] of Object.entries(cpuSchedulers)) {
  test(`${name}: hand-checked example and invariants`, () => {
    const result = assertInvariants(schedule, example, 2)
    assert.equal(result.algorithm, name)
    assertTimeline(result, expectedExample[name])
  })

  test(`${name}: single process after an initial idle interval`, () => {
    assertTimeline(assertInvariants(schedule, [process('A', 9, 3)], 10),
      [['IDLE', 0, 9], ['A', 9, 12]])
  })

  test(`${name}: unsorted arrivals, simultaneous ties and a later idle interval`, () => {
    const input = [process('Late', 10, 1), process('B', 2, 2), process('A', 2, 2)]
    assertTimeline(assertInvariants(schedule, input, 10),
      [['IDLE', 0, 2], ['B', 2, 4], ['A', 4, 6], ['IDLE', 6, 10], ['Late', 10, 11]])
  })

  test(`${name}: rejects empty lists, duplicates and invalid numeric inputs`, () => {
    assert.throws(() => schedule([], 2), /at least one/)
    assert.throws(() => schedule([process('A', 0, 1), process('A', 2, 3)], 2), /unique/)
    assert.throws(() => schedule([process('IDLE', 0, 1)], 2), /IDLE/)
    for (const [arrival, burst] of [[-1, 1], [0.5, 1], ['', 1], [0, 0], [0, -2], [0, 1.5], [0, '2'], [0, Infinity], [0, 1_000_001]]) {
      assert.throws(() => schedule([process('A', arrival, burst)], 2), /arrival and burst/)
    }
    assert.throws(() => schedule(Array.from({ length: 51 }, (_, i) => process('P' + i, 0, 1)), 2), /at most 50/)
  })
}

test('FCFS: keeps original order for simultaneous arrivals even when burst lengths differ', () => {
  assertTimeline(assertInvariants(fcfs, [process('B', 0, 4), process('A', 0, 1)]), [['B', 0, 4], ['A', 4, 5]])
})

test('SJF: picks the shortest available burst and uses earlier arrival on equal bursts', () => {
  const input = [process('First', 0, 5), process('Later', 2, 2), process('Earlier', 1, 2), process('Long', 1, 3), process('Future', 8, 1)]
  assertTimeline(assertInvariants(sjf, input),
    [['First', 0, 5], ['Earlier', 5, 7], ['Later', 7, 9], ['Future', 9, 10], ['Long', 10, 13]])
})

test('SRTF: remaining-time ties keep running, then a shorter arrival preempts', () => {
  const input = [process('A', 0, 6), process('B', 2, 4), process('C', 3, 1)]
  assertTimeline(assertInvariants(srtf, input), [['A', 0, 3], ['C', 3, 4], ['A', 4, 7], ['B', 7, 11]])
})

test('Round Robin: quantum 1 preserves each slice even when the same job runs again', () => {
  assertTimeline(assertInvariants(roundRobin, [process('A', 0, 3), process('B', 1, 1)], 1),
    [['A', 0, 1], ['B', 1, 2], ['A', 2, 3], ['A', 3, 4]])
})

test('Round Robin: arrivals during a slice and at its end join before the running job', () => {
  const input = [process('A', 0, 5), process('B', 0, 1), process('D', 3, 1), process('C', 2, 1)]
  const result = assertInvariants(roundRobin, input, 3)
  assertTimeline(result, [['A', 0, 3], ['B', 3, 4], ['C', 4, 5], ['D', 5, 6], ['A', 6, 8]])
  assert.deepEqual(result.steps[1].readyQueue, ['C', 'D', 'A'])
})

test('Round Robin: rejects invalid quantum and excessive slice count', () => {
  for (const quantum of [undefined, '', 0, -1, 2.5, '2', 1_000_001]) {
    assert.throws(() => roundRobin(example, quantum), /valid time quantum/)
  }
  assert.throws(() => roundRobin([process('A', 0, 2_001)], 1), /at most 2000 time slices/)
})

test('Priority Scheduling: lower wins, ties use arrival order, and no running job is interrupted', () => {
  const input = [process('A', 0, 5, 4), process('C', 2, 1, 0), process('B', 1, 1, 0), process('D', 1, 1, 2)]
  assertTimeline(assertInvariants(priorityScheduling, input),
    [['A', 0, 5], ['B', 5, 6], ['C', 6, 7], ['D', 7, 8]])
})

test('Priority Scheduling: rejects missing, negative, fractional and non-numeric priorities', () => {
  for (const priority of [undefined, -1, 0.5, '1', NaN]) {
    assert.throws(() => priorityScheduling([{ id: 'A', arrivalTime: 0, burstTime: 1, priority }]), /priority/)
  }
})
