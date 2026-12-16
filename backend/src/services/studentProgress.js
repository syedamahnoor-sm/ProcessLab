import { algorithms } from '../utils/simulationValidation.js'

export const moduleOrder = Object.keys(algorithms)
export const difficultyOrder = ['easy', 'medium', 'hard']
const percentage = (part, whole) => whole ? part / whole * 100 : null
const identifier = value => String(value)

function emptyGroup(key) {
  return { [key]: '', availableChallenges: 0, solvedChallenges: 0,
    availablePoints: 0, earnedPoints: 0, completionPercentage: null }
}

export function calculateProgress(catalog, bestGroups, lifetimeGroups) {
  const best = new Map(bestGroups.map(row => [identifier(row._id), row]))
  const modules = moduleOrder.map(module => ({ ...emptyGroup('module'), module,
    totalAttempts: 0, correctAttempts: 0, incorrectAttempts: 0, accuracyPercentage: null }))
  const difficulties = difficultyOrder.map(difficulty => ({ ...emptyGroup('difficulty'), difficulty }))
  const byModule = new Map(modules.map(row => [row.module, row]))
  const byDifficulty = new Map(difficulties.map(row => [row.difficulty, row]))
  const overview = { availableChallenges: 0, solvedChallenges: 0, availablePoints: 0,
    earnedPoints: 0, completionPercentage: null, totalAttempts: 0, correctAttempts: 0,
    incorrectAttempts: 0, accuracyPercentage: null }
  const unsolved = []

  for (const challenge of catalog) {
    const module = byModule.get(challenge.module)
    const difficulty = byDifficulty.get(challenge.difficulty)
    if (!module || !difficulty) throw Error('Unsupported active challenge metadata.')
    const group = best.get(identifier(challenge._id))
    const solved = (group?.correctCount ?? 0) > 0
    const earned = Math.min(challenge.points, Math.max(0, group?.bestScore ?? 0))
    for (const row of [overview, module, difficulty]) {
      row.availableChallenges++
      row.availablePoints += challenge.points
      if (solved) row.solvedChallenges++
      row.earnedPoints += earned
    }
    if (!solved) unsolved.push(challenge)
  }

  for (const group of lifetimeGroups) {
    const count = group.count
    overview.totalAttempts += count
    if (group._id.isCorrect) overview.correctAttempts += count
    const module = byModule.get(group._id.module)
    if (module) {
      module.totalAttempts += count
      if (group._id.isCorrect) module.correctAttempts += count
    }
  }
  overview.incorrectAttempts = overview.totalAttempts - overview.correctAttempts
  overview.completionPercentage = percentage(overview.solvedChallenges, overview.availableChallenges)
  overview.accuracyPercentage = percentage(overview.correctAttempts, overview.totalAttempts)
  for (const row of modules) {
    row.incorrectAttempts = row.totalAttempts - row.correctAttempts
    row.completionPercentage = percentage(row.solvedChallenges, row.availableChallenges)
    row.accuracyPercentage = percentage(row.correctAttempts, row.totalAttempts)
  }
  for (const row of difficulties) row.completionPercentage = percentage(row.solvedChallenges, row.availableChallenges)

  const recommendations = []
  if (catalog.length && !unsolved.length) {
    recommendations.push({ title: 'Review your learning', reason: 'You solved every active challenge. Explore a simulator to review an algorithm.', path: '/simulators/cpu-scheduling' })
  } else {
    const rankedModules = modules.filter(row => row.solvedChallenges < row.availableChallenges)
      .sort((a, b) => a.solvedChallenges / a.availableChallenges - b.solvedChallenges / b.availableChallenges ||
        moduleOrder.indexOf(a.module) - moduleOrder.indexOf(b.module))
    for (const row of rankedModules.slice(0, 3)) {
      const challenge = unsolved.filter(item => item.module === row.module)
        .sort((a, b) => difficultyOrder.indexOf(a.difficulty) - difficultyOrder.indexOf(b.difficulty) ||
          a.challengeId.localeCompare(b.challengeId))[0]
      recommendations.push({ title: challenge.title, module: row.module,
        reason: overview.totalAttempts ? `${row.solvedChallenges} of ${row.availableChallenges} active challenges solved in this module.` :
          'Start with an available challenge and build from the basics.',
        path: `/challenges/${challenge.challengeId}` })
    }
  }
  return { overview, modules, difficulties, recommendations }
}

export function recentLearning(attempts, simulations) {
  const activity = [
    ...attempts.map(row => ({ type: 'attempt', id: identifier(row._id),
      title: row.challengeSnapshot?.title ?? 'Unavailable challenge', module: row.challengeSnapshot?.module ?? null,
      isCorrect: row.isCorrect, score: row.score, maxScore: row.maxScore,
      at: row.createdAt, path: `/challenges/history?attempt=${identifier(row._id)}` })),
    ...simulations.map(row => ({ type: 'simulation', id: identifier(row._id), title: row.title,
      module: row.module, algorithm: row.algorithm, at: row.updatedAt,
      path: `/simulators/${row.module}?saved=${identifier(row._id)}` })),
  ]
  activity.sort((a, b) => new Date(b.at) - new Date(a.at) || a.type.localeCompare(b.type) || a.id.localeCompare(b.id))
  return activity.slice(0, 8)
}
