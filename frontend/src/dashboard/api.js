import { apiUrl } from '../auth/api.js'
import { simulatorModules } from '../modules.js'

const moduleIds = simulatorModules.map(item => item.path.split('/').at(-1))
const difficulties = ['easy', 'medium', 'hard']
const count = value => Number.isSafeInteger(value) && value >= 0
const percent = value => value === null || Number.isFinite(value) && value >= 0 && value <= 100
const path = value => typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\')
const date = value => typeof value === 'string' && Number.isFinite(Date.parse(value))
const matchesPercentage = (value, part, whole) => whole ?
  typeof value === 'number' && Math.abs(value - part / whole * 100) < 1e-6 : value === null

export const progressError = status => Object.assign(new Error(({ 401: 'Your session ended. Sign in again.',
  503: 'Personal progress is temporarily unavailable.' })[status] ??
  'Unable to load personal progress. Check your connection and retry.'), { status })

export function validDashboard(data) {
  const o = data?.overview
  if (!o || ![o.availableChallenges, o.solvedChallenges, o.availablePoints, o.earnedPoints,
    o.totalAttempts, o.correctAttempts, o.incorrectAttempts].every(count) ||
    o.solvedChallenges > o.availableChallenges || o.earnedPoints > o.availablePoints ||
    o.correctAttempts + o.incorrectAttempts !== o.totalAttempts ||
    !percent(o.completionPercentage) || !percent(o.accuracyPercentage) ||
    !matchesPercentage(o.completionPercentage, o.solvedChallenges, o.availableChallenges) ||
    !matchesPercentage(o.accuracyPercentage, o.correctAttempts, o.totalAttempts)) return false
  if (!Array.isArray(data.modules) || data.modules.length !== moduleIds.length ||
      !data.modules.every((row, i) => row?.module === moduleIds[i] &&
        [row.availableChallenges, row.solvedChallenges, row.availablePoints, row.earnedPoints,
          row.totalAttempts, row.correctAttempts, row.incorrectAttempts].every(count) &&
        row.solvedChallenges <= row.availableChallenges && row.earnedPoints <= row.availablePoints &&
        row.correctAttempts + row.incorrectAttempts === row.totalAttempts &&
        percent(row.completionPercentage) && percent(row.accuracyPercentage) &&
        matchesPercentage(row.completionPercentage, row.solvedChallenges, row.availableChallenges) &&
        matchesPercentage(row.accuracyPercentage, row.correctAttempts, row.totalAttempts))) return false
  if (!Array.isArray(data.difficulties) || data.difficulties.length !== difficulties.length ||
      !data.difficulties.every((row, i) => row?.difficulty === difficulties[i] &&
        [row.availableChallenges, row.solvedChallenges, row.availablePoints, row.earnedPoints].every(count) &&
        row.solvedChallenges <= row.availableChallenges && row.earnedPoints <= row.availablePoints &&
        percent(row.completionPercentage) &&
        matchesPercentage(row.completionPercentage, row.solvedChallenges, row.availableChallenges))) return false
  for (const field of ['availableChallenges', 'solvedChallenges', 'availablePoints', 'earnedPoints']) {
    if (data.modules.reduce((sum, row) => sum + row[field], 0) !== o[field] ||
        data.difficulties.reduce((sum, row) => sum + row[field], 0) !== o[field]) return false
  }
  if (!Array.isArray(data.recentActivity) || data.recentActivity.length > 8 ||
      !data.recentActivity.every(row => row && ['attempt', 'simulation'].includes(row.type) &&
        typeof row.title === 'string' && date(row.at) && path(row.path) &&
        (row.type !== 'attempt' || typeof row.isCorrect === 'boolean' && count(row.score) && count(row.maxScore)))) return false
  if (!Array.isArray(data.recentSavedSimulations) || data.recentSavedSimulations.length > 3 ||
      !data.recentSavedSimulations.every(row => row && typeof row.title === 'string' &&
        moduleIds.includes(row.module) && typeof row.algorithm === 'string' && date(row.updatedAt) && path(row.path))) return false
  if (!Array.isArray(data.recommendations) || data.recommendations.length > 3 ||
      !data.recommendations.every(row => row && typeof row.title === 'string' &&
        typeof row.reason === 'string' && path(row.path))) return false
  return true
}

export async function getDashboard(signal) {
  let response
  try {
    response = await fetch(new URL('/api/progress/dashboard', apiUrl), { credentials: 'include', cache: 'no-store',
      signal: AbortSignal.any([AbortSignal.timeout(15000), ...(signal ? [signal] : [])]) })
  } catch { throw progressError(0) }
  if (!response.ok) throw progressError(response.status)
  const data = await response.json().catch(() => null)
  if (!validDashboard(data)) throw progressError(0)
  return data
}

export const formatPercentage = value => value === null ? 'Unavailable' : `${Number(value.toFixed(1))}%`
