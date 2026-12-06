import assert from 'node:assert/strict'
import test from 'node:test'
import { bestAlgorithms, calculateCpuMetrics, compareCpuAlgorithms } from './cpuMetrics.js'
import { cpuSchedulers, fcfs, srtf, roundRobin, priorityScheduling } from './cpuScheduling.js'

const workload = [
  { id: 'P1', arrivalTime: 0, burstTime: 5, priority: 2 },
  { id: 'P2', arrivalTime: 1, burstTime: 3, priority: 3 },
  { id: 'P3', arrivalTime: 2, burstTime: 4, priority: 0 },
]
const algorithms = Object.keys(cpuSchedulers)

function timings(metrics) {
  return metrics.processes.map(({ completionTime, turnaroundTime, waitingTime, responseTime }) =>
    [completionTime, turnaroundTime, waitingTime, responseTime])
}

test('FCFS matches the hand-calculated per-process times and averages', () => {
  const metrics = calculateCpuMetrics(fcfs(workload))
  assert.deepEqual(timings(metrics), [[5, 5, 0, 0], [8, 7, 4, 4], [12, 10, 6, 6]])
  assert.equal(metrics.averageWaiting, 10 / 3)
  assert.equal(metrics.averageTurnaround, 22 / 3)
  assert.equal(metrics.averageResponse, 10 / 3)
  assert.equal(metrics.utilization, 100)
  assert.equal(metrics.throughput, 0.25)
})

test('SRTF separates first execution and completion after preemption', () => {
  const metrics = calculateCpuMetrics(srtf(workload))
  assert.deepEqual(timings(metrics), [[8, 8, 3, 0], [4, 3, 0, 0], [12, 10, 6, 6]])
  assert.deepEqual([metrics.averageWaiting, metrics.averageTurnaround, metrics.averageResponse], [3, 7, 2])
})

test('Round Robin counts waiting between separate slices', () => {
  const metrics = calculateCpuMetrics(roundRobin(workload, 2))
  assert.deepEqual(timings(metrics), [[12, 12, 7, 0], [9, 8, 5, 1], [11, 9, 5, 2]])
  assert.deepEqual([metrics.averageWaiting, metrics.averageTurnaround, metrics.averageResponse], [17 / 3, 29 / 3, 1])
})

test('non-preemptive priority chooses the smaller priority after the current job finishes', () => {
  const metrics = calculateCpuMetrics(priorityScheduling(workload))
  assert.deepEqual(timings(metrics), [[5, 5, 0, 0], [12, 11, 8, 8], [9, 7, 3, 3]])
  assert.deepEqual([metrics.averageWaiting, metrics.averageTurnaround, metrics.averageResponse], [11 / 3, 23 / 3, 11 / 3])
})

test('single process includes initial idle time and has zero waiting and response', () => {
  const metrics = calculateCpuMetrics(fcfs([{ id: 'A', arrivalTime: 3, burstTime: 2 }]))
  assert.deepEqual(timings(metrics), [[5, 2, 0, 0]])
  assert.deepEqual([metrics.totalTime, metrics.busyTime, metrics.idleTime, metrics.utilization, metrics.throughput], [5, 2, 3, 40, 0.2])
})

test('elapsed time includes idle gaps between processes', () => {
  const metrics = calculateCpuMetrics(fcfs([{ id: 'A', arrivalTime: 1, burstTime: 1 }, { id: 'B', arrivalTime: 5, burstTime: 3 }]))
  assert.deepEqual([metrics.totalTime, metrics.busyTime, metrics.idleTime, metrics.utilization, metrics.throughput], [8, 4, 4, 50, 0.25])
})

test('simultaneous arrivals preserve scheduling order and full utilization', () => {
  const metrics = calculateCpuMetrics(fcfs(workload.map((job) => ({ ...job, arrivalTime: 0 }))))
  assert.deepEqual(timings(metrics), [[5, 5, 0, 0], [8, 8, 5, 5], [12, 12, 8, 8]])
  assert.equal(metrics.utilization, 100)
})

test('metrics reject incomplete or inconsistent schedules', () => {
  const result = fcfs(workload)
  for (const broken of [
    null, {}, { ...result, totalTime: 0 }, { ...result, completion: [] },
    { ...result, completion: result.completion.slice(1) },
    { ...result, timeline: result.timeline.slice(1) },
    { ...result, completion: result.completion.map((job) => ({ ...job, firstExecutionTime: null })) },
    { ...result, timeline: [...result.timeline, { processId: 'IDLE', startTime: 12, endTime: 13 }], totalTime: 13 },
  ]) assert.throws(() => calculateCpuMetrics(broken), /invalid or incomplete/)
})

test('metrics are deterministic and preserve frozen original results', () => {
  const result = roundRobin(workload, 2)
  const copy = structuredClone(result)
  for (const list of [result.completion, result.timeline]) {
    list.forEach(Object.freeze)
    Object.freeze(list)
  }
  Object.freeze(result)
  const first = calculateCpuMetrics(result)
  assert.deepEqual(calculateCpuMetrics(result), first)
  assert.deepEqual(result, copy)
  assert.notEqual(first.processes[0], result.completion[0])
})

test('comparison runs all five algorithms on the same workload with objective-specific winners', () => {
  const rows = compareCpuAlgorithms(algorithms, workload, 2)
  assert.deepEqual(rows.map(({ id }) => id), algorithms)
  assert.deepEqual(rows.map(({ averageWaiting }) => averageWaiting), [10 / 3, 10 / 3, 3, 17 / 3, 11 / 3])
  assert.deepEqual(bestAlgorithms(rows, 'averageWaiting'), ['SRTF'])
  assert.deepEqual(bestAlgorithms(rows, 'averageResponse'), ['Round Robin'])
  assert.deepEqual(bestAlgorithms(rows, 'utilization', true), algorithms)
  assert.deepEqual(bestAlgorithms(rows, 'throughput', true), algorithms)
  assert.deepEqual(compareCpuAlgorithms(algorithms, workload, 2), rows)
})

test('comparison ties use tolerance rather than display rounding', () => {
  const rows = [{ id: 'A', value: 0.1 + 0.2 }, { id: 'B', value: 0.3 }, { id: 'C', value: 0.301 }]
  assert.deepEqual(bestAlgorithms(rows, 'value'), ['A', 'B'])
  assert.deepEqual(bestAlgorithms(rows, 'value', true), ['C'])
  const zero = compareCpuAlgorithms(['FCFS', 'SJF'], [{ id: 'A', arrivalTime: 0, burstTime: 1 }])
  assert.deepEqual(bestAlgorithms(zero, 'averageWaiting'), ['FCFS', 'SJF'])
})

test('comparison rejects fewer than two distinct algorithms', () => {
  assert.throws(() => compareCpuAlgorithms(['FCFS', 'FCFS'], workload), /at least two/)
})

test('comparison only requires configuration for included algorithms', () => {
  const noPriority = workload.map(({ id, arrivalTime, burstTime }) => ({ id, arrivalTime, burstTime }))
  assert.equal(compareCpuAlgorithms(['FCFS', 'SJF'], noPriority).length, 2)
  assert.throws(() => compareCpuAlgorithms(['FCFS', 'Round Robin'], noPriority), /Round Robin:.*quantum/)
  assert.throws(() => compareCpuAlgorithms(['FCFS', 'Priority Scheduling'], noPriority), /Priority Scheduling:.*priority/)
})

test('comparison identifies an execution limit failure without returning partial results', () => {
  const oversized = [{ id: 'A', arrivalTime: 0, burstTime: 2001 }]
  assert.throws(() => compareCpuAlgorithms(['FCFS', 'Round Robin'], oversized, 1), /Round Robin:.*2000 time slices/)
  assert.throws(() => compareCpuAlgorithms(['FCFS', 'SJF'], Array(51).fill(oversized[0])), /FCFS:.*50 processes/)
})
