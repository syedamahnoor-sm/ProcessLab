import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import mongoose from 'mongoose'
import { createApp } from '../src/app.js'
import { signToken } from '../src/utils/token.js'
import { challengeBank } from '../src/data/challengeBank.js'
import ChallengeAttempt from '../src/models/ChallengeAttempt.js'
import User from '../src/models/User.js'

const origin = 'http://localhost:5173'
const same = (left, right) => String(left) === String(right)

function matches(row, filter) {
  return Object.entries(filter).every(([key, value]) => {
    const actual = key.split('.').reduce((part, name) => part?.[name], row)
    return value?.$in ? value.$in.some(item => same(actual, item)) : same(actual, value)
  })
}

function query(rows) {
  let items = [...rows]
  return {
    sort(spec) { const keys = Object.entries(spec); items.sort((a, b) => {
      for (const [key, direction] of keys) {
        const av = key.split('.').reduce((part, name) => part?.[name], a)
        const bv = key.split('.').reduce((part, name) => part?.[name], b)
        const result = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv))
        if (result) return result * direction
      }
      return 0
    }); return this },
    skip(count) { items = items.slice(count); return this },
    limit(count) { items = items.slice(0, count); return this },
    select() { return this },
    lean: async () => rows._single ? items[0] ?? null : items,
    then(resolve, reject) { return Promise.resolve(items[0] ?? null).then(resolve, reject) },
  }
}

function persistenceDouble() {
  const bank = challengeBank.map(row => ({ ...structuredClone(row), _id: new mongoose.Types.ObjectId() }))
  const rows = []
  const challenges = {
    findOne(filter) { return query(Object.assign(bank.filter(row => matches(row, filter)), { _single: true })) },
    find(filter) { return query(bank.filter(row => matches(row, filter))) },
    countDocuments: async filter => bank.filter(row => matches(row, filter)).length,
  }
  const attempts = {
    rows,
    countDocuments: async filter => rows.filter(row => matches(row, filter)).length,
    findOne(filter) { return query(Object.assign(rows.filter(row => matches(row, filter)), { _single: true })) },
    find(filter) { return query(rows.filter(row => matches(row, filter))) },
    async create(data) {
      const doc = new ChallengeAttempt({ ...data, createdAt: new Date() })
      await doc.validate()
      if (rows.some(row => same(row.userId, data.userId) && row.submissionId === data.submissionId)) throw Object.assign(Error('duplicate'), { code: 11000 })
      const row = doc.toObject({ transform: false })
      rows.push(row)
      return row
    },
    async aggregate(pipeline) {
      const { userId, challengeId } = pipeline[0].$match
      return [...new Set(challengeId.$in.map(String))].map(id => {
        const matchesId = rows.filter(row => same(row.userId, userId) && same(row.challengeId, id))
        return { _id: id, attemptCount: matchesId.length, correctCount: matchesId.filter(row => row.isCorrect).length,
          bestScore: Math.max(0, ...matchesId.map(row => row.score)) }
      }).filter(row => row.attemptCount)
    },
  }
  return { challenges, attempts, bank }
}

async function setup(t) {
  const auth = { secret: randomBytes(32), seconds: 3600 }
  const accounts = [new User(), new User()]
  const users = { findById: id => ({ select: async () => accounts.find(user => user.id === id) }) }
  const database = { ready: async () => true }
  const store = persistenceDouble()
  const server = createApp({ origins: [origin], auth, database, users,
    challenges: store.challenges, attempts: store.attempts }).listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  t.after(() => server.close())
  const tokens = accounts.map(user => signToken(user.id, auth))
  async function call(method, path, body, token = tokens[0], source = origin) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api${path}`, {
      method, headers: { origin: source, cookie: token ? 'processlab_session=' + token : '', 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    assert.match(response.headers.get('cache-control') ?? '', /no-store/)
    const text = await response.text()
    assert.doesNotMatch(text, /passwordHash|sequenceMode|objective|revision|submissionId|userId|__v/)
    return { ...JSON.parse(text), status: response.status }
  }
  return { call, tokens, accounts, auth, database, store }
}

test('authenticated HTTP submissions persist full or zero scores and preserve best score', async t => {
  const { call, store } = await setup(t)
  const path = '/challenges/cpu-fcfs-easy/attempts'
  const answer = { type: 'number', value: 1.5 }
  const firstId = randomUUID()
  const first = await call('POST', path, { answer, submissionId: firstId })
  assert.equal(first.status, 201)
  assert.equal(first.attempt.score, 10)
  assert.equal(first.progress.bestScore, 10)
  assert.equal(first.progress.solved, true)
  assert.equal(store.attempts.rows.length, 1)
  assert.equal(store.attempts.rows[0].submittedAnswer.value, 1.5)
  assert.ok(first.feedback.steps.length > 1)
  const replay = await call('POST', path, { answer, submissionId: firstId })
  assert.equal(replay.status, 200)
  assert.equal(replay.attempt.id, first.attempt.id)
  assert.equal(store.attempts.rows.length, 1)
  assert.equal((await call('POST', path, { answer: { type: 'number', value: 2 }, submissionId: firstId })).status, 409)
  const wrong = await call('POST', path, { answer: { type: 'number', value: 2 }, submissionId: randomUUID() })
  assert.equal(wrong.status, 201)
  assert.equal(wrong.attempt.score, 0)
  assert.deepEqual(wrong.progress, { attemptCount: 2, correctCount: 1, bestScore: 10, solved: true })
  assert.equal((await call('GET', path)).pagination.total, 2)
  assert.equal((await call('GET', '/attempts?module=cpu-scheduling&correct=false')).pagination.total, 1)
  assert.equal((await call('GET', '/attempts?limit=1&page=2')).attempts.length, 1)
  assert.equal((await call('GET', '/attempts/' + first.attempt.id)).attempt.feedback.correctAnswer, 1.5)
})

test('concurrent HTTP retries share one persisted attempt and failures never award points', async t => {
  const { call, store, accounts, auth } = await setup(t)
  const path = '/challenges/cpu-fcfs-easy/attempts'
  const body = { answer: { type: 'number', value: 1.5 }, submissionId: randomUUID() }
  const results = await Promise.all([call('POST', path, body), call('POST', path, body)])
  assert.deepEqual(results.map(row => row.status).sort(), [200, 201])
  assert.equal(store.attempts.rows.length, 1)
  const originalCreate = store.attempts.create
  store.attempts.create = async () => { throw Error('private storage failure') }
  const failed = await call('POST', path, { ...body, submissionId: randomUUID() })
  assert.equal(failed.status, 500)
  assert.equal(failed.error, 'Internal server error.')
  assert.equal(store.attempts.rows.length, 1)
  store.attempts.create = originalCreate
  const expired = signToken(accounts[0].id, { ...auth, seconds: -1 })
  assert.equal((await call('GET', '/attempts', undefined, expired)).status, 401)
  accounts.splice(0, 1)
  assert.equal((await call('GET', '/attempts')).status, 401)
})

test('ownership, idempotency scope, input allowlists, Origin and outage checks fail closed', async t => {
  const { call, tokens, database, store } = await setup(t)
  const path = '/challenges/cpu-fcfs-easy/attempts'
  const submissionId = randomUUID()
  const body = { answer: { type: 'number', value: 1.5 }, submissionId }
  const first = await call('POST', path, body)
  assert.equal((await call('GET', '/attempts/' + first.attempt.id, undefined, tokens[1])).status, 404)
  assert.equal((await call('GET', '/attempts', undefined, tokens[1])).pagination.total, 0)
  assert.equal((await call('GET', path, undefined, tokens[1])).progress.attemptCount, 0)
  assert.equal((await call('POST', path, body, tokens[1])).status, 201)
  assert.equal((await call('POST', '/challenges/cpu-sjf-easy/attempts', body)).status, 409)
  for (const extra of [{ score: 10 }, { isCorrect: true }, { userId: tokens[1] }, { expectedAnswer: 1.5 }, { challengeId: 'x' }, { $set: {} }]) {
    assert.equal((await call('POST', path, { ...body, submissionId: randomUUID(), ...extra })).status, 400)
  }
  assert.equal((await call('POST', path, { answer: { type: 'number', value: '1.5' }, submissionId: randomUUID() })).status, 400)
  assert.equal((await call('POST', path, { ...body, submissionId: randomUUID() }, tokens[0], 'https://evil.example')).status, 403)
  assert.equal((await call('POST', path, { ...body, submissionId: randomUUID() }, '')).status, 401)
  assert.equal((await call('GET', '/attempts?module[$ne]=x')).status, 400)
  assert.equal((await call('GET', '/attempts/not-an-id')).status, 400)
  assert.equal((await call('POST', '/challenges/no-such-challenge/attempts', { ...body, submissionId: randomUUID() })).status, 404)
  assert.equal(store.attempts.rows.length, 2)
  database.ready = async () => false
  assert.equal((await call('POST', path, { ...body, submissionId: randomUUID() })).status, 503)
})

test('batch progress and historical snapshots keep private results independent of public catalog', async t => {
  const { call, store } = await setup(t)
  const path = '/challenges/bankers-easy/attempts'
  const saved = await call('POST', path, { answer: { type: 'safety', value: 'safe' }, submissionId: randomUUID() })
  const progress = await call('GET', '/challenges/progress?ids=bankers-easy,cpu-fcfs-easy')
  assert.equal(progress.progress['bankers-easy'].solved, true)
  assert.equal(progress.progress['cpu-fcfs-easy'].attemptCount, 0)
  const challenge = store.bank.find(row => row.challengeId === 'bankers-easy')
  challenge.isActive = false
  assert.equal((await call('GET', '/challenges/bankers-easy')).status, 404)
  assert.equal((await call('GET', '/attempts/' + saved.attempt.id)).attempt.feedback.correctAnswer, 'safe')
  const history = await call('GET', '/attempts')
  assert.equal(history.attempts[0].active, false)
  assert.equal(history.attempts[0].title, saved.attempt.title)
})
