import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { attemptQueryUrl, challengeError, getAttempt, listAttempts, listCatalogProgress,
  newSubmissionId, submitAttempt } from './api.js'
import { formatAnswer } from './format.js'

const id = '507f1f77bcf86cd799439011'
const attempt = { id, challengeId: 'cpu-fcfs-easy', title: 'FCFS', module: 'cpu-scheduling',
  algorithm: 'FCFS', difficulty: 'easy', submittedAnswer: { type: 'number', value: 1.5 },
  isCorrect: true, score: 10, maxScore: 10, createdAt: '2026-01-01T00:00:00.000Z' }
const feedback = { correctAnswer: 1.5, explanation: 'Waiting times are averaged.', steps: ['Compute P1.', 'Compute P2.'] }
const progress = { attemptCount: 1, correctCount: 1, bestScore: 10, solved: true }

test('attempt request includes credentialed Fetch, a stable submitted ID and normalized answer', async t => {
  let sent
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    sent = { url: String(url), options }
    return new Response(JSON.stringify({ attempt, feedback, progress }), { status: 201 })
  })
  const submissionId = newSubmissionId()
  assert.match(submissionId, /^[a-f0-9-]{36}$/)
  assert.notEqual(submissionId, newSubmissionId())
  const result = await submitAttempt('cpu-fcfs-easy', attempt.submittedAnswer, submissionId)
  assert.equal(result.attempt.score, 10)
  assert.match(sent.url, /\/api\/challenges\/cpu-fcfs-easy\/attempts$/)
  assert.equal(sent.options.method, 'POST')
  assert.equal(sent.options.credentials, 'include')
  assert.deepEqual(JSON.parse(sent.options.body), { answer: attempt.submittedAnswer, submissionId })
  t.mock.restoreAll()
  assert.match(attemptQueryUrl('/api/attempts', { module: 'cpu-scheduling', correct: false, page: 2 }).search,
    /module=cpu-scheduling/)
  assert.match(challengeError(401).message, /Sign in/)
  assert.match(challengeError(409).message, /submission ID/)
  assert.deepEqual(formatAnswer({ type: 'sequence', value: ['P1', 'P2'] }), 'P1 → P2')
})

test('history and feedback responses require actual private records and valid progress', async t => {
  const page = { attempts: [attempt], pagination: { page: 1, limit: 12, total: 1, totalPages: 1 } }
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify(page), { status: 200 }))
  assert.equal((await listAttempts({ correct: 'true' })).attempts[0].id, id)
  t.mock.restoreAll()
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ attempt: { ...attempt, feedback } }), { status: 200 }))
  assert.equal((await getAttempt(id)).feedback.steps.length, 2)
  t.mock.restoreAll()
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ progress: { 'cpu-fcfs-easy': progress } }), { status: 200 }))
  assert.equal((await listCatalogProgress(['cpu-fcfs-easy']))['cpu-fcfs-easy'].solved, true)
  t.mock.restoreAll()
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ progress: { 'cpu-fcfs-easy': { ...progress, solved: false } } }), { status: 200 }))
  await assert.rejects(listCatalogProgress(['cpu-fcfs-easy']), /could not be reached/)
})

test('network failures, malformed feedback and invalid IDs never produce success', async t => {
  const submissionId = randomUUID()
  t.mock.method(globalThis, 'fetch', async () => { throw Error('network') })
  await assert.rejects(submitAttempt('cpu-fcfs-easy', attempt.submittedAnswer, submissionId), /could not be reached/)
  t.mock.restoreAll()
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ attempt, feedback: { ...feedback, steps: [123] }, progress }), { status: 201 }))
  await assert.rejects(submitAttempt('cpu-fcfs-easy', attempt.submittedAnswer, submissionId), /could not be reached/)
  await assert.rejects(getAttempt('invalid'), /Check/)
  assert.equal(challengeError(503).status, 503)
})
