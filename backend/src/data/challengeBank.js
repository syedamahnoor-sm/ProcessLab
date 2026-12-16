// Curated server-side questions. Expected answers and explanations are never
// returned by the public challenge API. Answers are derived from simulator code.
import { cpuSchedulers } from '../../../frontend/src/algorithms/cpuScheduling.js'
import { calculateCpuMetrics } from '../../../frontend/src/algorithms/cpuMetrics.js'
import { allocateMemory } from '../../../frontend/src/algorithms/memoryAllocation.js'
import { simulatePages } from '../../../frontend/src/algorithms/pageReplacement.js'
import { pageMetrics } from '../../../frontend/src/algorithms/pageMetrics.js'
import { analyzeSafety } from '../../../frontend/src/algorithms/bankersAlgorithm.js'
import { simulateDisk } from '../../../frontend/src/algorithms/diskScheduling.js'

const difficulties = ['easy', 'medium', 'hard']
const points = { easy: 10, medium: 20, hard: 30 }
const moduleAlgorithms = [
  ['cpu-scheduling', ['FCFS', 'SJF', 'SRTF', 'Round Robin', 'Priority Scheduling']],
  ['memory-allocation', ['First Fit', 'Best Fit', 'Worst Fit']],
  ['page-replacement', ['FIFO', 'LRU', 'Optimal']],
  ['deadlock-avoidance', ["Banker's Algorithm"]],
  ['disk-scheduling', ['FCFS', 'SSTF', 'SCAN', 'C-SCAN', 'LOOK']],
]

function cpuConfig(algorithm, level) {
  const examples = [
    [{ id: 'P1', arrivalTime: 0, burstTime: 4 }, { id: 'P2', arrivalTime: 1, burstTime: 2 }],
    [{ id: 'P1', arrivalTime: 0, burstTime: 6 }, { id: 'P2', arrivalTime: 1, burstTime: 3 }, { id: 'P3', arrivalTime: 4, burstTime: 2 }],
    [{ id: 'P1', arrivalTime: 0, burstTime: 7, priority: 2 }, { id: 'P2', arrivalTime: 2, burstTime: 4, priority: 0 }, { id: 'P3', arrivalTime: 3, burstTime: 2, priority: 1 }, { id: 'P4', arrivalTime: 9, burstTime: 1, priority: 3 }],
  ]
  const processes = structuredClone(examples[level])
  if (algorithm === 'Priority Scheduling' && processes.some(row => row.priority === undefined)) {
    processes.forEach((row, i) => { row.priority = i % 3 })
  }
  return { processes, ...(algorithm === 'Round Robin' ? { quantum: [2, 3, 2][level] } : {}) }
}

function memoryConfig(level) {
  return [
    { blocks: [{ id: 'B1', size: 120 }, { id: 'B2', size: 240 }], processes: [{ id: 'P1', size: 100 }, { id: 'P2', size: 180 }] },
    { blocks: [{ id: 'B1', size: 100 }, { id: 'B2', size: 260 }, { id: 'B3', size: 180 }], processes: [{ id: 'P1', size: 160 }, { id: 'P2', size: 90 }, { id: 'P3', size: 210 }] },
    { blocks: [{ id: 'B1', size: 300 }, { id: 'B2', size: 170 }, { id: 'B3', size: 420 }, { id: 'B4', size: 40 }], processes: [{ id: 'P1', size: 160 }, { id: 'P2', size: 240 }, { id: 'P3', size: 100 }, { id: 'P4', size: 350 }, { id: 'P5', size: 80 }] },
  ][level]
}

function pageConfig(level) {
  return [
    { references: [1, 2, 1, 3, 2], frameCount: 2 },
    { references: [0, 1, 2, 0, 3, 0, 4], frameCount: 3 },
    { references: [1, 2, 3, 1, 4, 2, 5, 1, 2, 3, 4, 5], frameCount: 3 },
  ][level]
}

function bankerConfig(level) {
  return [
    { processCount: 2, resourceCount: 1, allocation: [[1], [0]], maximum: [[1], [1]], available: [0] },
    { processCount: 3, resourceCount: 2, allocation: [[1, 0], [0, 1], [1, 1]], maximum: [[2, 1], [1, 2], [1, 1]], available: [1, 1] },
    { processCount: 3, resourceCount: 2, allocation: [[1, 0], [0, 1], [0, 0]], maximum: [[1, 1], [1, 1], [0, 0]], available: [0, 0] },
  ][level]
}

function diskConfig(algorithm, level) {
  const queue = [
    [10, 35, 22], [72, 15, 90, 41, 41], [98, 183, 37, 122, 14, 124, 65, 67],
  ][level]
  return { queue: [...queue], head: [20, 50, 53][level], maximum: [99, 120, 199][level],
    direction: ['FCFS', 'SSTF'].includes(algorithm) ? 'right' : (level === 1 ? 'left' : 'right') }
}

function makeChallenge(module, algorithm, difficulty, level) {
  const base = { module, algorithm, difficulty, difficultyOrder: level, points: points[difficulty], isActive: true, options: [] }
  const index = difficulty + '-' + level
  if (module === 'cpu-scheduling') {
    const configuration = cpuConfig(algorithm, level)
    const workload = algorithm === 'Priority Scheduling' ? configuration.processes : configuration.processes.map(({ id, arrivalTime, burstTime }) => ({ id, arrivalTime, burstTime }))
    const result = cpuSchedulers[algorithm](workload, configuration.quantum)
    const expected = level === 1
      ? [...result.completion].sort((a, b) => a.completionTime - b.completionTime).map(row => row.id)
      : Number(calculateCpuMetrics(result)[level === 2 ? 'averageResponse' : 'averageWaiting'].toFixed(2))
    const sequence = level === 1
    const convention = algorithm === 'Priority Scheduling' ? ' Smaller priority numbers mean higher priority.'
      : algorithm === 'Round Robin' ? ' Arrivals at a time-slice boundary join before the running process is requeued.'
        : algorithm === 'SRTF' ? ' Equal remaining times do not preempt the running process.'
          : ' Ready-process ties follow the simulator arrival and input-order rules.'
    return { ...base, challengeId: 'cpu-' + algorithm.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-') + '-' + difficulty,
      title: `${algorithm}: ${['calculate average waiting', 'follow changing arrivals', 'interpret response time'][level]}`,
      question: sequence ? `Using ${algorithm}${configuration.quantum ? ` with quantum ${configuration.quantum}` : ''}, list the process completion order for the displayed workload.`
        : `Using ${algorithm}${configuration.quantum ? ` with quantum ${configuration.quantum}` : ''}, calculate the average ${level === 2 ? 'response' : 'waiting'} time. Round to two decimal places; the unit is time units.${convention}`,
      configuration, answerType: sequence ? 'sequence' : 'number', objective: sequence ? 'sequence' : 'metric', expectedAnswer: expected,
      explanation: sequence ? 'The completion order follows the completed jobs in the calculated schedule.' : `The simulator's ${level === 2 ? 'response' : 'waiting'} time metric is calculated from the completed schedule and rounded to two decimal places.`,
      sequenceMode: sequence ? 'exact' : undefined, sequenceLength: sequence ? expected.length : undefined,
      numericPrecision: sequence ? undefined : 2 }
  }
  if (module === 'memory-allocation') {
    const configuration = memoryConfig(level)
    const result = allocateMemory(algorithm, configuration.blocks, configuration.processes)
    const failed = result.allocations.filter(row => !row.success).map(row => row.processId)
    if (level === 0) {
      const answer = result.allocations[0].blockId ?? 'none'
      const options = [...configuration.blocks.map(row => ({ id: row.id.toLowerCase(), label: row.id })), { id: 'none', label: 'No block can hold P1' }]
      return { ...base, challengeId: `memory-${algorithm.toLowerCase().replaceAll(' ', '-')}-${difficulty}`, title: `${algorithm}: choose the first placement`,
        question: `Which block does ${algorithm} select for P1? A request occupies one variable-sized contiguous block.`, configuration,
        answerType: 'option', objective: 'choice', expectedAnswer: answer.toLowerCase(), options,
        explanation: `The algorithm selects ${answer === 'none' ? 'no block' : answer} according to its placement rule.` }
    }
    const expected = level === 1 ? result.allocations.filter(row => row.success).length : failed
    return { ...base, challengeId: `memory-${algorithm.toLowerCase().replaceAll(' ', '-')}-${difficulty}`, title: `${algorithm}: ${level === 1 ? 'count successful placements' : 'identify requests that do not fit'}`,
      question: level === 1 ? `How many of the requests receive a block under ${algorithm}? Enter a whole-number count.`
        : `List the process identifiers that remain unallocated under ${algorithm}, in original request order. Enter an empty sequence if all fit.`,
      configuration, answerType: level === 1 ? 'number' : 'sequence', objective: level === 1 ? 'metric' : 'sequence', expectedAnswer: expected,
      sequenceMode: 'exact', sequenceLength: expected.length, numericPrecision: level === 1 ? 0 : undefined,
      explanation: "Each process must fit in one block's remaining contiguous capacity; failed requests do not change the blocks." }
  }
  if (module === 'page-replacement') {
    const configuration = pageConfig(level)
    const result = simulatePages(algorithm, configuration.references, configuration.frameCount)
    if (level === 0) {
      const evicted = result.decisions.find(row => row.evicted !== null)?.evicted
      const options = [...new Set(configuration.references)].map((page, i) => ({ id: 'page-' + i, label: `Page ${page}` }))
      const correct = options.find((_, i) => Number(options[i].label.slice(5)) === evicted)?.id ?? options[0].id
      return { ...base, challengeId: `pages-${algorithm.toLowerCase()}-${difficulty}`, title: `${algorithm}: inspect the first replacement`,
        question: `Which page is evicted at the first replacement under ${algorithm}? Read references in order with ${configuration.frameCount} frames.`,
        configuration, answerType: 'option', objective: 'choice', options, expectedAnswer: correct,
        explanation: `The first replacement decision evicts page ${evicted}.` }
    }
    const expected = level === 1 ? result.faults : result.decisions.filter(row => row.evicted !== null).map(row => row.evicted)
    return { ...base, challengeId: `pages-${algorithm.toLowerCase()}-${difficulty}`, title: `${algorithm}: ${level === 1 ? 'count page faults' : 'trace evicted pages'}`,
      question: level === 1 ? `How many page faults occur under ${algorithm} with ${configuration.frameCount} frames? A fault includes an empty-frame load.`
        : `List the page numbers evicted by ${algorithm}, in order. Empty-frame loads are not evictions.`, configuration,
      answerType: level === 1 ? 'number' : 'sequence', objective: level === 1 ? 'metric' : 'sequence', expectedAnswer: expected,
      ...(level === 1 ? { numericPrecision: 0 } : { sequenceMode: 'exact', sequenceLength: expected.length, allowRepeated: true }),
      explanation: 'A fault occurs when a referenced page is absent; an eviction only occurs when every frame is occupied.' }
  }
  if (module === 'deadlock-avoidance') {
    const configuration = bankerConfig(level)
    const result = analyzeSafety(configuration)
    const sequence = level === 1 && result.safe
    return { ...base, challengeId: `bankers-${difficulty}`, title: ["Banker's Algorithm: test a claim", "Banker's Algorithm: find a safe order", "Banker's Algorithm: interpret an unsafe state"][level],
      question: level === 1 ? 'Give one valid complete safe sequence, using the process identifiers shown. More than one safe sequence may exist.'
        : `Under the declared maximum claims, is this configuration safe? Choose safe or unsafe. Unsafe does not prove an existing deadlock.`,
      configuration, answerType: sequence ? 'sequence' : 'safety', objective: sequence ? 'sequence' : 'safety',
      expectedAnswer: sequence ? result.safeSequence : (result.safe ? 'safe' : 'unsafe'),
      sequenceMode: sequence ? 'valid-safe-sequence' : undefined, sequenceLength: sequence ? configuration.processCount : undefined,
      allowRepeated: false, explanation: result.explanation }
  }
  const configuration = diskConfig(algorithm, level)
  const result = simulateDisk({ ...configuration, queue: configuration.queue.join(', '), algorithm })
  if (level === 1) {
    const first = result.serviceOrder[0]
    const options = result.requests.map(request => ({ id: request.id.toLowerCase(), label: `${request.id} — cylinder ${request.cylinder}` }))
    return { ...base, challengeId: `disk-${algorithm.toLowerCase()}-${difficulty}`, title: `${algorithm}: identify the next request`,
      question: `Which request is serviced first by ${algorithm}? Directional algorithms begin ${configuration.direction}.`, configuration,
      answerType: 'option', objective: 'choice', options, expectedAnswer: first.id.toLowerCase(),
      explanation: `The first serviced request is ${first.id} at cylinder ${first.cylinder}.` }
  }
  const sequence = level === 2
  return { ...base, challengeId: `disk-${algorithm.toLowerCase()}-${difficulty}`, title: `${algorithm}: ${sequence ? 'trace service order' : 'calculate cylinder movement'}`,
    question: sequence ? `List the request identifiers in service order under ${algorithm}, preserving duplicate requests as separate IDs.`
      : `Calculate total head movement for ${algorithm}. Include physical boundary and wrap travel where required. Answer in cylinders.`,
    configuration, answerType: sequence ? 'sequence' : 'number', objective: sequence ? 'sequence' : 'metric',
    expectedAnswer: sequence ? result.servicedIds : result.totalMovement, sequenceMode: 'exact', sequenceLength: sequence ? result.servicedIds.length : undefined,
    allowRepeated: false, numericPrecision: sequence ? undefined : 0,
    explanation: `The simulator calculates ${result.totalMovement} cylinders of movement across ${result.events.length} movement events.` }
}

export const challengeBank = moduleAlgorithms.flatMap(([module, algorithms]) =>
  algorithms.flatMap(algorithm => difficulties.map((difficulty, level) => makeChallenge(module, algorithm, difficulty, level))))

export const challengeBankSummary = Object.freeze({
  total: challengeBank.length,
  byDifficulty: Object.fromEntries(difficulties.map(level => [level, challengeBank.filter(row => row.difficulty === level).length])),
  possiblePoints: challengeBank.reduce((sum, row) => sum + row.points, 0),
})
