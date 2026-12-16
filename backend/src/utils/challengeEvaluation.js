import { createHash } from 'node:crypto'
import { validSubmission } from './answerValidation.js'
import { cpuSchedulers } from '../../../frontend/src/algorithms/cpuScheduling.js'
import { calculateCpuMetrics } from '../../../frontend/src/algorithms/cpuMetrics.js'
import { allocateMemory } from '../../../frontend/src/algorithms/memoryAllocation.js'
import { simulatePages } from '../../../frontend/src/algorithms/pageReplacement.js'
import { analyzeSafety } from '../../../frontend/src/algorithms/bankersAlgorithm.js'
import { simulateDisk } from '../../../frontend/src/algorithms/diskScheduling.js'

export function normalizeChallengeAnswer(challenge, answer) {
  if (!validSubmission(answer) || answer.type !== challenge.answerType) return null
  let value = answer.value
  if (answer.type === 'number') {
    const precision = challenge.numericPrecision
    if (!Number.isInteger(precision) || precision < 0 || precision > 4 ||
        (precision === 0 && !Number.isInteger(value)) ||
        Math.abs(value - Number(value.toFixed(precision))) > 1e-9) return null
  } else if (answer.type === 'option') {
    if (!challenge.options?.some(option => option.id === value)) return null
  } else if (answer.type === 'sequence') {
    if (value.length !== challenge.sequenceLength) return null
    const config = challenge.configuration
    const allowed = challenge.module === 'deadlock-avoidance'
      ? Array.from({ length: config.processCount }, (_, i) => 'P' + i)
      : challenge.module === 'disk-scheduling' ? config.queue.map((_, i) => 'R' + (i + 1))
        : challenge.module === 'page-replacement' ? config.references
          : config.processes.map(row => row.id)
    if (challenge.module === 'page-replacement') {
      value = value.map(item => typeof item === 'string' && /^\d+$/.test(item) ? Number(item) : item)
    }
    if (!value.every(item => allowed.includes(item)) ||
        (!challenge.allowRepeated && new Set(value.map(String)).size !== value.length)) return null
  }
  return { type: answer.type, value: structuredClone(value) }
}

function safeSequence(challenge, sequence) {
  const { allocation, maximum, available, resourceCount } = challenge.configuration
  const work = [...available]
  const steps = [`Initial Work = [${work.join(', ')}].`]
  for (const id of sequence) {
    const index = Number(id.slice(1))
    const need = maximum[index].map((value, r) => value - allocation[index][r])
    const shortage = need.findIndex((value, r) => value > work[r])
    if (shortage !== -1) {
      steps.push(`${id} needs ${need[shortage]} units of ${String.fromCharCode(65 + shortage)}; Work has ${work[shortage]}. Shortfall: ${need[shortage] - work[shortage]}.`)
      return { valid: false, steps }
    }
    for (let r = 0; r < resourceCount; r++) work[r] += allocation[index][r]
    steps.push(`${id} can finish: Need [${need.join(', ')}] fits Work. It releases [${allocation[index].join(', ')}]; Work becomes [${work.join(', ')}].`)
  }
  return { valid: true, steps }
}

function solutionSteps(challenge, answer, safeResult) {
  const config = challenge.configuration
  switch (challenge.module) {
    case 'cpu-scheduling': {
      const result = cpuSchedulers[challenge.algorithm](config.processes, config.quantum)
      const metrics = calculateCpuMetrics(result)
      const steps = result.timeline.map(slice => `${slice.processId} runs from ${slice.startTime} to ${slice.endTime}.`)
      for (const row of result.completion) {
        steps.push(`${row.id}: turnaround ${row.completionTime} - ${row.arrivalTime} = ${row.completionTime - row.arrivalTime}; waiting ${row.completionTime - row.arrivalTime} - ${row.burstTime} = ${row.completionTime - row.arrivalTime - row.burstTime}; response ${row.firstExecutionTime} - ${row.arrivalTime} = ${row.firstExecutionTime - row.arrivalTime}.`)
      }
      if (challenge.answerType === 'number') steps.push(`Average ${challenge.question.includes('average response') ? 'response' : 'waiting'} time = ${challenge.question.includes('average response') ? metrics.averageResponse : metrics.averageWaiting} time units, rounded to ${challenge.numericPrecision} decimal places.`)
      else steps.push(`Completion order: ${challenge.expectedAnswer.join(' → ')}. This is distinct from execution-slice order.`)
      return steps.slice(0, 100)
    }
    case 'memory-allocation': {
      const result = allocateMemory(challenge.algorithm, config.blocks, config.processes)
      return result.allocations.map(row => row.success
        ? `${row.processId} needs ${row.requirement} KB. ${row.blockId} had ${row.before} KB free; ${row.after} KB remains. ${row.explanation}`
        : `${row.processId} needs ${row.requirement} KB and remains unallocated. ${row.explanation}`)
    }
    case 'page-replacement': {
      const result = simulatePages(challenge.algorithm, config.references, config.frameCount)
      return [...result.decisions.map(row => `Reference ${row.index + 1}, page ${row.page}: ${row.hit ? 'hit' : row.evicted === null ? 'fault, loaded into an empty frame' : `fault, evicted page ${row.evicted}`}. Frames: [${row.after.map(page => page === null ? 'empty' : page).join(', ')}].`),
        `Totals: ${result.faults} faults, ${result.hits} hits, ${result.replacements} actual replacements.`]
    }
    case 'deadlock-avoidance': {
      if (challenge.sequenceMode === 'valid-safe-sequence') return safeResult.steps
      const result = analyzeSafety(config)
      const steps = [`Need = Maximum - Allocation. Initial Work = [${config.available.join(', ')}].`]
      for (const row of result.evaluations) steps.push(`${row.processId}: ${row.explanation} Work after evaluation: [${row.workAfter.join(', ')}].`)
      steps.push(result.safe ? `A complete safe sequence exists: ${result.safeSequence.join(' → ')}.` : 'No complete safe sequence was found under the declared claims. Unsafe does not prove an existing deadlock.')
      return steps.slice(0, 100)
    }
    case 'disk-scheduling': {
      const result = simulateDisk({ ...config, queue: config.queue.join(', '), algorithm: challenge.algorithm })
      return [...result.events.map(row => `${row.type === 'service' ? `${row.requestId} service` : row.type}: ${row.previous} → ${row.destination}, distance ${row.distance}, cumulative ${row.cumulative} cylinders. ${row.explanation}`),
        `Request service order: ${result.servicedIds.join(' → ')}. Total head movement: ${result.totalMovement} cylinders; boundary and wrap travel count where applicable.`]
    }
  }
  return []
}

export function challengeRevision(challenge) {
  const fields = ['challengeId', 'question', 'configuration', 'answerType', 'expectedAnswer', 'explanation', 'points', 'sequenceMode', 'numericPrecision', 'options']
  return createHash('sha256').update(JSON.stringify(fields.map(key => challenge[key] ?? null))).digest('hex')
}

export function evaluateChallenge(challenge, answer) {
  const policyPoints = { easy: 10, medium: 20, hard: 30 }[challenge.difficulty]
  if (challenge.points !== policyPoints) throw Error('Challenge points do not match the grading policy.')
  const submittedAnswer = normalizeChallengeAnswer(challenge, answer)
  if (!submittedAnswer) return null
  const value = submittedAnswer.value
  const safeResult = challenge.sequenceMode === 'valid-safe-sequence' ? safeSequence(challenge, value) : null
  const isCorrect = safeResult ? safeResult.valid : Array.isArray(value)
    ? JSON.stringify(value) === JSON.stringify(challenge.expectedAnswer)
    : value === challenge.expectedAnswer
  const correctAnswer = safeResult?.valid ? structuredClone(value) : structuredClone(challenge.expectedAnswer)
  return {
    submittedAnswer, isCorrect, score: isCorrect ? challenge.points : 0, maxScore: challenge.points,
    feedback: {
      correctAnswer,
      explanation: safeResult ? (safeResult.valid ? 'Your complete sequence is safe: each process can finish and release its allocation.' : 'This order cannot complete because a process needs more resources than the current Work vector provides.') : challenge.explanation,
      steps: solutionSteps(challenge, submittedAnswer, safeResult),
    },
  }
}
