import { validateDeadlockInputs } from './deadlockInputs.js'

// completionSequence lists all hypothetical completions, including partial progress.
// Only a complete order is a safeSequence. Work never changes the input Available.
export function analyzeSafety(config) {
  const { valid, error, errors, need, inventory } = validateDeadlockInputs(config)
  if (!valid) throw new RangeError(error ?? Object.values(errors)[0])

  const allocation = config.allocation.map(row => row.map(Number))
  const maximum = config.maximum.map(row => row.map(Number))
  const available = config.available.map(Number)
  const processIds = allocation.map((_, i) => 'P' + i)
  const resourceIds = inventory.map(row => row.id)
  const work = [...available]
  const finish = processIds.map(() => false)
  const completionSequence = []
  const evaluations = []
  const snapshots = []
  let pass = 0

  function shortfallsFor(i) {
    const gaps = []
    need[i].forEach((required, j) => {
      if (required > work[j]) {
        gaps.push({ resource: resourceIds[j], required, available: work[j], shortfall: required - work[j] })
      }
    })
    return gaps
  }

  function record(type, explanation, details = {}) {
    snapshots.push({
      step: snapshots.length, type, pass, explanation,
      processId: null, need: null, eligible: null, released: null, shortfalls: [],
      workBefore: [...work], workAfter: [...work], finish: [...finish],
      completionSequence: [...completionSequence],
      unfinished: processIds.filter((_, i) => !finish[i]),
      ...details,
    })
  }

  record('initial', 'Work starts at Available. Every process is unfinished.')
  while (completionSequence.length < processIds.length) {
    pass++
    const completedBeforePass = completionSequence.length
    for (const [i, processId] of processIds.entries()) {
      if (finish[i]) continue
      const workBefore = [...work]
      const shortfalls = shortfallsFor(i)
      const eligible = shortfalls.length === 0
      if (eligible) {
        // Any borrowed Need is returned too, so only Allocation increases Work.
        allocation[i].forEach((units, j) => { work[j] += units })
        finish[i] = true
        completionSequence.push(processId)
      }
      const explanation = eligible
        ? 'All needs fit within Work. ' + processId + ' finishes and releases its allocation.'
        : 'Wait for more units of ' + shortfalls.map(gap => gap.resource).join(', ') + '. Work stays unchanged.'
      record('evaluation', explanation, {
        evaluation: evaluations.length + 1, processId, need: [...need[i]], workBefore,
        eligible, shortfalls, released: eligible ? [...allocation[i]] : null,
      })
      evaluations.push(structuredClone(snapshots.at(-1)))
    }
    if (completionSequence.length === completedBeforePass) break
  }

  const safe = finish.every(Boolean)
  const explanation = safe
    ? 'Every process can finish in this order. Other safe sequences may also exist.'
    : 'No complete safe sequence exists under the declared maximum demands. A full pass made no progress. This does not prove an existing deadlock.'
  record('final', explanation, { safe })

  const unfinished = []
  processIds.forEach((processId, i) => {
    if (!finish[i]) unfinished.push({ processId, need: [...need[i]], shortfalls: shortfallsFor(i) })
  })
  const resources = inventory.map((row, j) => ({
    ...row, work: work[j], released: work[j] - available[j],
    held: allocation.reduce((sum, units, i) => finish[i] ? sum : sum + units[j], 0),
  }))

  return {
    algorithm: 'bankers', processIds, resourceIds, allocation, maximum, available, need, resources,
    safe, safeSequence: safe ? [...completionSequence] : null, completionSequence,
    finalWork: work, finalFinish: finish, unfinished, evaluations, snapshots, explanation,
  }
}
