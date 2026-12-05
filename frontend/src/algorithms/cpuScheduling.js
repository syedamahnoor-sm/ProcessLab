export const schedulingLimits = { processes: 50, time: 1_000_000, roundRobinSlices: 2_000 }

function isIntegerInRange(value, minimum) {
  return Number.isSafeInteger(value) && value >= minimum && value <= schedulingLimits.time
}

function validate(processes, algorithm, quantum) {
  if (!Array.isArray(processes) || !processes.length) throw new Error('Add at least one process.')
  if (processes.length > schedulingLimits.processes) {
    throw new Error(`Use at most ${schedulingLimits.processes} processes.`)
  }

  const ids = new Set()
  for (const process of processes) {
    const { id, arrivalTime, burstTime, priority } = process ?? {}
    if (typeof id !== 'string' || !id.trim() || id === 'IDLE' || ids.has(id)) {
      throw new Error('Process identifiers must be unique, non-empty, and different from IDLE.')
    }
    ids.add(id)
    if (!isIntegerInRange(arrivalTime, 0) || !isIntegerInRange(burstTime, 1)) {
      throw new Error(`Check arrival and burst times for ${id}.`)
    }
    if ((algorithm === 'Priority Scheduling' || priority !== undefined) && !isIntegerInRange(priority, 0)) {
      throw new Error(`Check the priority for ${id}.`)
    }
  }

  if (algorithm === 'Round Robin') {
    if (!isIntegerInRange(quantum, 1)) throw new Error('Enter a valid time quantum.')
    const slices = processes.reduce((total, { burstTime }) => total + Math.ceil(burstTime / quantum), 0)
    if (slices > schedulingLimits.roundRobinSlices) {
      throw new Error(`Round Robin supports at most ${schedulingLimits.roundRobinSlices} time slices. Increase the quantum or reduce the bursts.`)
    }
  }
}

function arrivalOrder(a, b) {
  return a.arrivalTime - b.arrivalTime || a.inputOrder - b.inputOrder
}

function createSimulation(algorithm, input, quantum) {
  validate(input, algorithm, quantum)
  const processes = input.map((process) => ({ ...process }))
  const jobs = processes.map((process, inputOrder) => ({
    ...process, inputOrder, remaining: process.burstTime, firstExecutionTime: null, completionTime: null,
  }))
  const arrivals = [...jobs].sort(arrivalOrder)
  const timeline = []
  const steps = []
  let time = 0

  function record(runningProcessId, ready, explanation) {
    steps.push({
      time,
      runningProcessId,
      readyQueue: ready.map(({ id }) => id),
      remainingBurstTimes: Object.fromEntries(jobs.map(({ id, remaining }) => [id, remaining])),
      completedProcesses: jobs.filter(({ remaining }) => remaining === 0).map(({ id }) => id),
      explanation,
    })
  }

  function idleUntil(nextArrival) {
    record(null, [], 'No process is ready. Advance to the next arrival.')
    timeline.push({ processId: 'IDLE', startTime: time, endTime: nextArrival })
    time = nextArrival
  }

  function run(job, duration, ready, explanation) {
    record(job.id, ready, explanation)
    job.firstExecutionTime ??= time
    timeline.push({ processId: job.id, startTime: time, endTime: time + duration })
    time += duration
    job.remaining -= duration
    if (job.remaining === 0) job.completionTime = time
  }

  function finish() {
    record(null, [], 'All processes have completed.')
    const completion = jobs.map(({ id, arrivalTime, burstTime, firstExecutionTime, completionTime }) => ({
      id, arrivalTime, burstTime, firstExecutionTime, completionTime,
    }))
    return { algorithm, processes, timeline, completion, steps, totalTime: time }
  }

  return { arrivals, get time() { return time }, idleUntil, run, finish }
}

function nonPreemptive(algorithm, processes, compare, reason) {
  const simulation = createSimulation(algorithm, processes)
  const pending = [...simulation.arrivals]

  while (pending.length) {
    if (pending[0].arrivalTime > simulation.time) simulation.idleUntil(pending[0].arrivalTime)
    // Only arrived jobs compete. All policies use arrival and input order for ties.
    const ready = pending.filter((job) => job.arrivalTime <= simulation.time).sort(compare)
    const [job, ...waiting] = ready
    pending.splice(pending.indexOf(job), 1)
    simulation.run(job, job.burstTime, waiting, `${job.id} runs to completion. ${reason}`)
  }

  return simulation.finish()
}

export function fcfs(processes) {
  return nonPreemptive('FCFS', processes, arrivalOrder, 'It arrived first among ready processes.')
}

export function sjf(processes) {
  return nonPreemptive('SJF', processes,
    (a, b) => a.burstTime - b.burstTime || arrivalOrder(a, b),
    'It has the shortest burst among ready processes.')
}

export function priorityScheduling(processes) {
  return nonPreemptive('Priority Scheduling', processes,
    (a, b) => a.priority - b.priority || arrivalOrder(a, b),
    'It has the highest priority among ready processes.')
}

export function srtf(processes) {
  const simulation = createSimulation('SRTF', processes)
  const pending = [...simulation.arrivals]

  while (pending.length) {
    if (pending[0].arrivalTime > simulation.time) simulation.idleUntil(pending[0].arrivalTime)
    const ready = pending.filter((job) => job.arrivalTime <= simulation.time)
      .sort((a, b) => a.remaining - b.remaining || arrivalOrder(a, b))
    const [job, ...waiting] = ready

    // An arrival only interrupts the current job if its burst is strictly shorter
    // than the time still needed at that arrival. Equal remaining times keep running.
    const preempting = pending.find((candidate) => {
      const elapsed = candidate.arrivalTime - simulation.time
      return elapsed > 0 && candidate.remaining < job.remaining - elapsed
    })
    const duration = preempting ? preempting.arrivalTime - simulation.time : job.remaining
    const decision = preempting
      ? `${job.id} runs until a shorter job arrives at time ${preempting.arrivalTime}.`
      : `${job.id} has the shortest remaining time and runs to completion.`
    simulation.run(job, duration, waiting, decision)
    if (job.remaining === 0) pending.splice(pending.indexOf(job), 1)
  }

  return simulation.finish()
}

export function roundRobin(processes, quantum) {
  const simulation = createSimulation('Round Robin', processes, quantum)
  const { arrivals } = simulation
  const ready = []
  let nextArrival = 0

  function enqueueArrivals() {
    while (nextArrival < arrivals.length && arrivals[nextArrival].arrivalTime <= simulation.time) {
      ready.push(arrivals[nextArrival++])
    }
  }

  while (ready.length || nextArrival < arrivals.length) {
    if (!ready.length && arrivals[nextArrival].arrivalTime > simulation.time) {
      simulation.idleUntil(arrivals[nextArrival].arrivalTime)
    }
    enqueueArrivals()
    const job = ready.shift()
    const duration = Math.min(job.remaining, quantum)
    simulation.run(job, duration, ready, `${job.id} takes the next FIFO turn for ${duration} time units.`)
    // Include arrivals at the slice boundary before putting this job back in line.
    enqueueArrivals()
    if (job.remaining > 0) ready.push(job)
  }

  return simulation.finish()
}

export const cpuSchedulers = {
  FCFS: fcfs,
  SJF: sjf,
  SRTF: srtf,
  'Round Robin': roundRobin,
  'Priority Scheduling': priorityScheduling,
}
