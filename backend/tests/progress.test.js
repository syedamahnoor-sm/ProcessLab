import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import mongoose from 'mongoose'
import { createApp } from '../src/app.js'
import { signToken } from '../src/utils/token.js'
import User from '../src/models/User.js'
import { calculateProgress, recentLearning } from '../src/services/studentProgress.js'

const id = () => new mongoose.Types.ObjectId()
const A = { _id: id(), challengeId: 'cpu-a', title: 'CPU A', module: 'cpu-scheduling', difficulty: 'easy', points: 10 }
const B = { _id: id(), challengeId: 'cpu-b', title: 'CPU B', module: 'cpu-scheduling', difficulty: 'medium', points: 20 }
const C = { _id: id(), challengeId: 'memory-c', title: 'Memory C', module: 'memory-allocation', difficulty: 'hard', points: 30 }
const catalog = [A, B, C]
const best = [{ _id: A._id, correctCount: 2, bestScore: 10 }, { _id: B._id, correctCount: 0, bestScore: 0 },
  { _id: C._id, correctCount: 1, bestScore: 30 }, { _id: id(), correctCount: 1, bestScore: 20 }]
const lifetime = [{ _id: { module: 'cpu-scheduling', isCorrect: true }, count: 2 },
  { _id: { module: 'cpu-scheduling', isCorrect: false }, count: 2 },
  { _id: { module: 'memory-allocation', isCorrect: true }, count: 1 },
  { _id: { module: 'disk-scheduling', isCorrect: true }, count: 1 }]

test('independent three-challenge fixture keeps current catalog separate from lifetime activity', () => {
  const before = structuredClone({ catalog, best, lifetime })
  const value = calculateProgress(catalog, best, lifetime)
  assert.deepEqual({ available: value.overview.availableChallenges, solved: value.overview.solvedChallenges,
    points: value.overview.availablePoints, earned: value.overview.earnedPoints,
    attempts: value.overview.totalAttempts, correct: value.overview.correctAttempts,
    incorrect: value.overview.incorrectAttempts },
  { available: 3, solved: 2, points: 60, earned: 40, attempts: 6, correct: 4, incorrect: 2 })
  assert.equal(value.overview.completionPercentage, 2 / 3 * 100)
  assert.equal(value.overview.accuracyPercentage, 4 / 6 * 100)
  assert.equal(value.modules[0].solvedChallenges, 1)
  assert.equal(value.modules[0].availableChallenges, 2)
  assert.equal(value.modules[1].solvedChallenges, 1)
  assert.equal(value.modules[4].totalAttempts, 1)
  assert.deepEqual(value.difficulties.map(row => row.availablePoints), [10, 20, 30])
  assert.equal(value.recommendations[0].path, '/challenges/cpu-b')
  assert.deepEqual(structuredClone({ catalog, best, lifetime }), before)
})

test('empty, complete, incorrect and changed-catalog cases stay bounded and honest', () => {
  const empty = calculateProgress([], [], [])
  assert.equal(empty.overview.completionPercentage, null)
  assert.equal(empty.overview.accuracyPercentage, null)
  assert.deepEqual(empty.recommendations, [])
  const newStudent = calculateProgress(catalog, [], [])
  assert.equal(newStudent.overview.availablePoints, 60)
  assert.equal(newStudent.overview.earnedPoints, 0)
  assert.equal(newStudent.recommendations[0].path, '/challenges/cpu-a')
  const wrong = calculateProgress([A], [{ _id: A._id, correctCount: 0, bestScore: 0 }],
    [{ _id: { module: A.module, isCorrect: false }, count: 2 }])
  assert.equal(wrong.overview.accuracyPercentage, 0)
  const changed = calculateProgress([{ ...A, points: 5 }], [{ _id: A._id, correctCount: 3, bestScore: 10 }], lifetime)
  assert.equal(changed.overview.earnedPoints, 5)
  assert.equal(changed.overview.availablePoints, 5)
  const complete = calculateProgress([A], [{ _id: A._id, correctCount: 2, bestScore: 10 }],
    [{ _id: { module: A.module, isCorrect: true }, count: 2 }])
  assert.equal(complete.overview.completionPercentage, 100)
  assert.equal(complete.overview.accuracyPercentage, 100)
  assert.equal(complete.recommendations[0].path, '/simulators/cpu-scheduling')
})

test('recent activities merge newest first and use stable ties', () => {
  const at = '2026-01-01T00:00:00.000Z'
  const activities = recentLearning([{ _id: id(), challengeSnapshot: { title: 'Answer', module: 'cpu-scheduling' },
    isCorrect: true, score: 10, maxScore: 10, createdAt: at }],
  [{ _id: id(), title: 'Saved', module: 'cpu-scheduling', algorithm: 'FCFS', updatedAt: at }])
  assert.deepEqual(activities.map(row => row.type), ['attempt', 'simulation'])
  assert.match(activities[0].path, /^\/challenges\/history\?attempt=/)
})

test('authenticated dashboard HTTP uses scoped doubles, no-store and sanitized errors', async t => {
  const students = [new User({ name: 'First Student' }), new User({ name: 'Second Student' })]
  const auth = { secret: randomBytes(32), seconds: 3600 }
  const database = { ready: async () => true }
  const owned = new Map([[students[0].id, { catalog, best, lifetime }],
    [students[1].id, { catalog, best: [], lifetime: [] }]])
  let fail = false
  const query = rows => ({ select() { return this }, sort() { return this }, limit() { return this },
    lean: async () => { if (fail) throw Error('private storage secret'); return rows } })
  const challenges = { find: () => query(catalog) }
  const attempts = {
    aggregate: async pipeline => {
      if (fail) throw Error('private storage secret')
      const owner = String(pipeline[0].$match.userId)
      return owned.get(owner)[pipeline[1].$group._id === '$challengeId' ? 'best' : 'lifetime']
    },
    find: filter => query(filter.userId.toString() === students[0].id ? [{ _id: id(),
      challengeSnapshot: { title: 'A', module: 'cpu-scheduling' }, isCorrect: true,
      score: 10, maxScore: 10, createdAt: new Date() }] : []),
  }
  const records = { find: filter => query(filter.userId.toString() === students[0].id ? [{ _id: id(),
    title: 'Saved', module: 'cpu-scheduling', algorithm: 'FCFS', updatedAt: new Date() }] : []) }
  const users = { findById: owner => ({ select: async () => students.find(student => student.id === owner) }) }
  const server = createApp({ origins: ['http://localhost:5173'], auth, database, users, records, challenges, attempts })
    .listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  t.after(() => server.close())
  async function call(token, suffix = '') {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/progress/dashboard${suffix}`, {
      headers: { cookie: token ? `processlab_session=${token}` : '' },
    })
    return { status: response.status, cache: response.headers.get('cache-control'), text: await response.text() }
  }
  const first = await call(signToken(students[0].id, auth))
  assert.equal(first.status, 200)
  assert.match(first.cache, /no-store/)
  assert.equal(JSON.parse(first.text).overview.earnedPoints, 40)
  assert.doesNotMatch(first.text, /passwordHash|expectedAnswer|feedbackSnapshot|private storage secret/)
  const second = await call(signToken(students[1].id, auth))
  assert.equal(JSON.parse(second.text).overview.earnedPoints, 0)
  assert.equal(JSON.parse(second.text).recentSavedSimulations.length, 0)
  assert.equal((await call('')).status, 401)
  assert.equal((await call(signToken(students[0].id, auth), '?userId=' + students[1].id)).status, 400)
  assert.equal((await call(signToken(students[0].id, { ...auth, seconds: -1 }))).status, 401)
  const removed = students.shift()
  assert.equal((await call(signToken(removed.id, auth))).status, 401)
  students.unshift(removed)
  database.ready = async () => false
  assert.equal((await call(signToken(students[0].id, auth))).status, 503)
  database.ready = async () => true
  fail = true
  const broken = await call(signToken(students[0].id, auth))
  assert.equal(broken.status, 500)
  assert.doesNotMatch(broken.text, /private storage secret/)
})
