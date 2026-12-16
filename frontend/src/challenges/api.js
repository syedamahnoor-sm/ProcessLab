import { apiUrl } from '../auth/api.js'
import { validSimulation } from '../../../shared/simulationValidation.mjs'

export function challengeError(status) {
  const messages = { 400: 'Check the search and filter values.', 404: 'This challenge is not available.',
    503: 'The challenge library is temporarily unavailable.', 429: 'Too many requests. Wait a moment and retry.' }
  return Object.assign(new Error(messages[status] ?? 'The challenge service could not be reached. Check your connection and retry.'), { status })
}

export function challengeQueryUrl(query = {}) {
  const url = new URL('/api/challenges', apiUrl)
  for (const [key, value] of Object.entries(query)) if (value !== '' && value != null) url.searchParams.set(key, String(value))
  return url
}

function validSummary(row) {
  const keys = ['id', 'title', 'module', 'algorithm', 'difficulty', 'answerType', 'points']
  return row && Object.keys(row).every(key => keys.includes(key)) && keys.every(key => Object.hasOwn(row, key)) &&
    typeof row.id === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.id) && typeof row.title === 'string' &&
    ['cpu-scheduling', 'memory-allocation', 'page-replacement', 'deadlock-avoidance', 'disk-scheduling'].includes(row.module) &&
    typeof row.algorithm === 'string' && ['easy', 'medium', 'hard'].includes(row.difficulty) &&
    ['number', 'option', 'safety', 'sequence'].includes(row.answerType) && Number.isInteger(row.points)
}

export async function listChallenges(query = {}, signal) {
  let response
  try {
    response = await fetch(challengeQueryUrl(query), { credentials: 'include', cache: 'no-store',
      signal: AbortSignal.any([AbortSignal.timeout(15000), ...(signal ? [signal] : [])]) })
  } catch { throw challengeError(0) }
  if (!response.ok) throw challengeError(response.status)
  const data = await response.json().catch(() => null)
  const p = data?.pagination
  if (!Array.isArray(data?.challenges) || !data.challenges.every(validSummary) || !Array.isArray(data?.coverage) ||
      data.coverage.length !== 5 || data.coverage.some(item => !item ||
        !['cpu-scheduling', 'memory-allocation', 'page-replacement', 'deadlock-avoidance', 'disk-scheduling'].includes(item.module) || !Number.isSafeInteger(item.count) || item.count < 0) || !p ||
      ![p.page, p.limit, p.total, p.totalPages].every(Number.isSafeInteger) || p.page < 1 || p.limit < 1 || p.limit > 50 || p.total < 0 ||
      p.totalPages !== Math.ceil(p.total / p.limit)) throw challengeError(0)
  return data
}

export async function getChallenge(id, signal) {
  if (typeof id !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id.length > 80) throw challengeError(400)
  let response
  try {
    response = await fetch(new URL('/api/challenges/' + id, apiUrl), { credentials: 'include', cache: 'no-store',
      signal: AbortSignal.any([AbortSignal.timeout(15000), ...(signal ? [signal] : [])]) })
  } catch { throw challengeError(0) }
  if (!response.ok) throw challengeError(response.status)
  const data = await response.json().catch(() => null)
  const row = data?.challenge
  const summary = row && Object.fromEntries(['id', 'title', 'module', 'algorithm', 'difficulty', 'answerType', 'points']
    .filter(key => Object.hasOwn(row, key)).map(key => [key, row[key]]))
  const detailKeys = ['id', 'title', 'module', 'algorithm', 'difficulty', 'answerType', 'points', 'question', 'configuration', 'options', 'sequenceLength', 'allowRepeated', 'numericPrecision']
  const optionsValid = row?.options?.every(option => option && Object.keys(option).every(key => ['id', 'label'].includes(key)) &&
    typeof option.id === 'string' && /^[A-Za-z0-9_-]{1,32}$/.test(option.id) && typeof option.label === 'string' && option.label.trim().length > 0 && option.label.length <= 160) &&
    new Set((row?.options ?? []).map(option => option.id)).size === (row?.options ?? []).length &&
    (row?.answerType === 'option' ? row.options.length >= 2 : row?.options.length === 0)
  const constraintsValid = row?.answerType === 'number'
    ? Number.isInteger(row.numericPrecision) && row.numericPrecision >= 0 && row.numericPrecision <= 4
    : row?.answerType === 'sequence'
      ? Number.isInteger(row.sequenceLength) && row.sequenceLength >= 1 && row.sequenceLength <= 100 && typeof row.allowRepeated === 'boolean'
      : row?.sequenceLength === null && typeof row.allowRepeated === 'boolean'
  if (!validSummary(summary) || row.id !== id || typeof row.question !== 'string' || !row.configuration || !Array.isArray(row.options) ||
      Object.keys(row).some(key => !detailKeys.includes(key)) || 'expectedAnswer' in row || 'explanation' in row ||
      !validSimulation(row.module, row.algorithm, row.configuration) ||
      !optionsValid || !constraintsValid) {
    throw challengeError(0)
  }
  return row
}
