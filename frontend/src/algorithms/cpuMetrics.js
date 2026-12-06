import { cpuSchedulers } from './cpuScheduling.js'

export function calculateCpuMetrics(result) {
  const { totalTime, completion, timeline } = result ?? {}
  const invalid = () => new Error('Scheduling results are invalid or incomplete.')
  if (!Number.isSafeInteger(totalTime) || totalTime <= 0
      || !Array.isArray(completion) || !completion.length || !Array.isArray(timeline)) throw invalid()

  const jobs = new Map()
  for (const job of completion) {
    if (!job || typeof job.id !== 'string' || !job.id.trim() || job.id === 'IDLE' || jobs.has(job.id)
        || ![job.arrivalTime, job.burstTime, job.firstExecutionTime, job.completionTime].every(Number.isSafeInteger)
        || job.arrivalTime < 0 || job.burstTime <= 0 || job.firstExecutionTime < job.arrivalTime
        || job.completionTime <= job.firstExecutionTime) throw invalid()
    jobs.set(job.id, { job, duration: 0, first: null, last: null })
  }

  let elapsed = 0
  let busyTime = 0
  for (const segment of timeline) {
    const { processId, startTime, endTime } = segment ?? {}
    if (startTime !== elapsed || !Number.isSafeInteger(endTime) || endTime <= startTime || endTime > totalTime) throw invalid()
    if (processId !== 'IDLE') {
      const entry = jobs.get(processId)
      if (!entry || startTime < entry.job.arrivalTime) throw invalid()
      const duration = endTime - startTime
      entry.first ??= startTime
      entry.last = endTime
      entry.duration += duration
      busyTime += duration
    }
    elapsed = endTime
  }
  if (elapsed !== totalTime || timeline.at(-1)?.processId === 'IDLE') throw invalid()

  const processes = [...jobs.values()].map(({ job, duration, first, last }) => {
    if (duration !== job.burstTime || first !== job.firstExecutionTime || last !== job.completionTime) throw invalid()
    const turnaroundTime = job.completionTime - job.arrivalTime
    return {
      ...job,
      turnaroundTime,
      waitingTime: turnaroundTime - job.burstTime,
      responseTime: job.firstExecutionTime - job.arrivalTime,
    }
  })

  const average = (key) => processes.reduce((sum, process) => sum + process[key], 0) / processes.length
  return {
    processes,
    averageWaiting: average('waitingTime'),
    averageTurnaround: average('turnaroundTime'),
    averageResponse: average('responseTime'),
    totalTime,
    busyTime,
    idleTime: totalTime - busyTime,
    utilization: busyTime / totalTime * 100,
    throughput: processes.length / totalTime,
  }
}

export function compareCpuAlgorithms(algorithms, processes, quantum) {
  const selected = [...new Set(algorithms)]
  if (selected.length < 2) throw new Error('Select at least two algorithms.')

  return selected.map((algorithm) => {
    try {
      if (!Object.hasOwn(cpuSchedulers, algorithm)) throw new Error('Unknown scheduling algorithm.')
      const workload = algorithm === 'Priority Scheduling' ? processes
        : processes.map(({ id, arrivalTime, burstTime }) => ({ id, arrivalTime, burstTime }))
      return { id: algorithm, ...calculateCpuMetrics(cpuSchedulers[algorithm](workload, quantum)) }
    } catch (error) {
      throw new Error(`${algorithm}: ${error.message}`)
    }
  })
}

export function bestAlgorithms(rows, key, higherIsBetter = false) {
  if (!rows.length) return []
  const best = (higherIsBetter ? Math.max : Math.min)(...rows.map((row) => row[key]))
  return rows.filter((row) => Math.abs(row[key] - best) <=
    8 * Number.EPSILON * Math.max(1, Math.abs(best), Math.abs(row[key])))
    .map(({ id }) => id)
}
