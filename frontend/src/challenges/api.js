import { apiUrl } from '../auth/api.js'
import { validSimulation } from '../../../shared/simulationValidation.mjs'

export function challengeError(status) {
  const messages = { 400: 'Check the search and filter values.', 404: 'This challenge is not available.',
    401: 'Your session ended. Sign in again.', 403: 'This site cannot submit answers. Check the site address.',
    409: 'This submission ID was already used for a different answer. Start a new attempt.',
    503: 'Challenge services are temporarily unavailable.', 429: 'Too many requests. Wait a moment and retry.' }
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

export const newSubmissionId = () => crypto.randomUUID()

export function attemptQueryUrl(path, query = {}) {
  const url = new URL(path, apiUrl)
  for (const [key, value] of Object.entries(query)) if (value !== '' && value != null) url.searchParams.set(key, String(value))
  return url
}

async function privateRequest(path, { method = 'GET', body, query, signal } = {}) {
  let response
  try {
    response = await fetch(attemptQueryUrl(path, query), { method, credentials: 'include', cache: 'no-store',
      headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.any([AbortSignal.timeout(15000), ...(signal ? [signal] : [])]) })
  } catch { throw challengeError(0) }
  if (!response.ok) throw challengeError(response.status)
  const data = await response.json().catch(() => null)
  if (!data || typeof data !== 'object') throw challengeError(0)
  return data
}

const validAttempt = row => row && typeof row.id === 'string' && /^[a-f0-9]{24}$/i.test(row.id) &&
  typeof row.challengeId === 'string' && typeof row.title === 'string' &&
  typeof row.isCorrect === 'boolean' && Number.isInteger(row.score) && Number.isInteger(row.maxScore) &&
  row.score === (row.isCorrect ? row.maxScore : 0) && Number.isFinite(Date.parse(row.createdAt)) &&
  row.submittedAnswer && ['number', 'option', 'sequence', 'safety'].includes(row.submittedAnswer.type)

const validProgress = row => row && [row.attemptCount, row.correctCount, row.bestScore].every(Number.isSafeInteger) &&
  row.attemptCount >= 0 && row.correctCount >= 0 && row.correctCount <= row.attemptCount &&
  typeof row.solved === 'boolean' && row.solved === (row.correctCount > 0)

export async function submitAttempt(id, answer, submissionId) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id ?? '') || !/^[0-9a-f-]{36}$/i.test(submissionId ?? '')) throw challengeError(400)
  const data = await privateRequest(`/api/challenges/${id}/attempts`, { method: 'POST', body: { answer, submissionId } })
  if (!validAttempt(data.attempt) || data.attempt.challengeId !== id || !validProgress(data.progress) ||
      !data.feedback || !Array.isArray(data.feedback.steps) || data.feedback.steps.some(step => typeof step !== 'string') ||
      typeof data.feedback.explanation !== 'string' || !Object.hasOwn(data.feedback, 'correctAnswer')) throw challengeError(0)
  return data
}

function validPage(data) {
  const p = data?.pagination
  return Array.isArray(data?.attempts) && data.attempts.every(validAttempt) && p &&
    [p.page, p.limit, p.total, p.totalPages].every(Number.isSafeInteger) && p.page >= 1 &&
    p.limit >= 1 && p.limit <= 50 && p.total >= 0 && p.totalPages === Math.ceil(p.total / p.limit)
}

export async function listChallengeAttempts(id, query = {}, signal) {
  const data = await privateRequest(`/api/challenges/${id}/attempts`, { query, signal })
  if (!validPage(data) || !validProgress(data.progress)) throw challengeError(0)
  return data
}

export async function listAttempts(query = {}, signal) {
  const data = await privateRequest('/api/attempts', { query, signal })
  if (!validPage(data)) throw challengeError(0)
  return data
}

export async function getAttempt(id, signal) {
  if (!/^[a-f0-9]{24}$/i.test(id ?? '')) throw challengeError(400)
  const data = await privateRequest(`/api/attempts/${id}`, { signal })
  if (!validAttempt(data.attempt) || !data.attempt.feedback || !Array.isArray(data.attempt.feedback.steps)) throw challengeError(0)
  return data.attempt
}

export async function listCatalogProgress(ids, signal) {
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 50 || ids.some(id => !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))) throw challengeError(400)
  const data = await privateRequest('/api/challenges/progress', { query: { ids: ids.join(',') }, signal })
  if (!data.progress || typeof data.progress !== 'object' ||
      Object.entries(data.progress).some(([id, row]) => !ids.includes(id) || !validProgress(row))) throw challengeError(0)
  return data.progress
}
