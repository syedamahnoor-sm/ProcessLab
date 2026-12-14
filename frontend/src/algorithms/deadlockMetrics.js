// Each successful evaluation completes exactly one process. The two
// boundary snapshots record state without evaluating a process.
export function deadlockMetrics(result, snapshot = result.snapshots.at(-1)) {
  const total = result.processIds.length
  const completed = snapshot.completionSequence.length
  const evaluations = snapshot.type === 'final' ? result.evaluations.length : snapshot.step
  return {
    total, completed, unfinished: snapshot.unfinished.length,
    progress: completed / total * 100, pass: snapshot.pass,
    evaluations, successful: completed, deferred: evaluations - completed,
  }
}

export function workSegments(result, snapshot) {
  return result.resources.map(({ id, total }, j) => {
    const before = snapshot.workBefore[j]
    const released = snapshot.released?.[j] ?? 0
    const after = snapshot.workAfter[j]
    const held = total - after
    const widths = [before, released, held].map(value => total ? value / total * 100 : 0)
    return { id, total, before, released, after, held, widths }
  })
}

export function processStatus(result, snapshot, i) {
  if (snapshot.finish[i]) return 'Completed'
  if (snapshot.type === 'final') return 'Unfinished'
  const seen = result.evaluations.some(row => row.step <= snapshot.step && row.processId === result.processIds[i])
  return seen ? 'Deferred' : 'Pending'
}
