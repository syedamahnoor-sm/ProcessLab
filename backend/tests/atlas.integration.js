import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import mongoose from 'mongoose'
import { createApp } from '../src/app.js'
import { matchesPassword } from '../src/utils/password.js'
import { databaseName } from '../src/config/env.js'
import { connectionOptions, createDatabase } from '../src/config/database.js'
import User from '../src/models/User.js'
import SavedSimulation from '../src/models/SavedSimulation.js'
import Challenge from '../src/models/Challenge.js'
import ChallengeAttempt from '../src/models/ChallengeAttempt.js'
import { challengeBank } from '../src/data/challengeBank.js'
import { seedChallenges } from '../scripts/seedChallenges.js'
import { challengeRevision } from '../src/utils/challengeEvaluation.js'
import { examples } from './fixtures.js'
import { fixtureFetch, startFixtureServer, stopFixtureServer } from './httpFixture.js'

const uri = process.env.MONGODB_TEST_URI

async function verifyLibrary(server, origin, owner, cookie) {
  const base = 'http://127.0.0.1:' + server.address().port + '/api/'
  async function call(session, method, path, data, status = 200) {
    const res = await fixtureFetch(base + path, {
      method, headers: { origin, cookie: session, 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    assert.equal(res.status, status, `${method} ${path} expected HTTP ${status}, received ${res.status}`)
    return { json: await res.json(), cookie: res.headers.get('set-cookie')?.split(';')[0] }
  }
  const email = randomUUID() + '@example.invalid'
  const second = await call('', 'POST', 'auth/register', {
    name: 'Second Student', email, password: randomUUID(),
  }, 201)
  const other = second.json.user.id
  const created = []
  try {
    for (const [userId, session] of [[owner, cookie], [other, second.cookie]]) {
      for (const data of examples) {
        const { json } = await call(session, 'POST', 'simulations', data, 201)
        const { id } = json.simulation
        created.push({ _id: id, userId })
        const stored = await call(session, 'GET', 'simulations/' + id)
        assert.deepEqual(stored.json.simulation.configuration, data.configuration)
      }
      const list = await call(session, 'GET', 'simulations?sort=az&limit=2&page=2')
      assert.equal(list.json.pagination.total, 5)
      assert.deepEqual(list.json.simulations.map(row => row.title), ['Memory', 'Pages'])
    }
    const path = 'simulations/' + created[0]._id
    for (const method of ['GET', 'PATCH', 'DELETE']) {
      await call(second.cookie, method, path, method === 'PATCH' ? { title: 'Other' } : undefined, 404)
    }
    const original = (await call(cookie, 'GET', path)).json.simulation
    await call(cookie, 'PATCH', path, { title: 'Practice.*' })
    const results = await call(cookie, 'GET', 'simulations?module=cpu-scheduling&search=.*')
    assert.equal(results.json.pagination.total, 1)
    const configuration = { ...original.configuration, quantum: 3 }
    await call(cookie, 'PATCH', path, { configuration })
    const updated = (await call(cookie, 'GET', path)).json.simulation
    assert.equal(updated.title, 'Practice.*')
    assert.equal(updated.createdAt, original.createdAt)
    assert.ok(updated.updatedAt > original.updatedAt)
    assert.deepEqual(updated.configuration, configuration)
    await call(cookie, 'DELETE', path)
    await call(cookie, 'GET', path, undefined, 404)
  } finally {
    for (const match of created) await SavedSimulation.deleteOne(match)
    await User.deleteOne({ _id: other, email })
  }
}

// Runs only after the dedicated database and its indexes have been checked.
async function verifyAuthentication() {
  const origin = 'http://localhost:5173'
  const auth = { secret: randomBytes(32), seconds: 3600, secure: false }
  const database = createDatabase(uri)
  const server = await startFixtureServer(createApp({ origins: [origin], database, auth }))
  const email = randomUUID() + '@example.invalid'
  const password = randomUUID()
  let id
  async function call(path, data, cookie = '') {
    return fixtureFetch('http://127.0.0.1:' + server.address().port + '/api/auth/' + path, {
      method: path === 'me' ? 'GET' : 'POST',
      headers: { origin, cookie, 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
  }
  try {
    const data = { name: 'Test Student', email, password }
    const created = await call('register', data)
    assert.equal(created.status, 201)
    id = (await created.json()).user.id
    const user = await User.findById(id).select('+passwordHash')
    assert.ok(await matchesPassword(password, user.passwordHash))
    assert.equal((await call('register', data)).status, 409)
    const first = created.headers.get('set-cookie').split(';')[0]
    await verifyLibrary(server, origin, id, first)
    assert.equal((await call('me', undefined, first)).status, 200)
    assert.equal((await call('login', { email, password: randomUUID() })).status, 401)
    const login = await call('login', { email, password })
    assert.equal(login.status, 200)
    const cookie = login.headers.get('set-cookie').split(';')[0]
    const restored = await call('me', undefined, cookie)
    assert.equal((await restored.json()).user.id, id)
    assert.equal((await call('me', undefined, 'processlab_session=invalid')).status, 401)
    const logout = await call('logout', undefined, cookie)
    assert.equal(logout.status, 200)
    assert.match(logout.headers.get('set-cookie'), /Expires=.*1970/)
    assert.equal((await call('me')).status, 401)
    assert.equal((await User.deleteOne({ _id: id, email })).deletedCount, 1)
    assert.equal((await call('me', undefined, cookie)).status, 401)
  } finally {
    await stopFixtureServer(server)
    if (id) await User.deleteOne({ _id: id, email })
  }
}

async function verifyChallengeCatalog(database) {
  const origin = 'http://localhost:5173'
  const server = await startFixtureServer(createApp({ origins: [origin], database }))
  try {
    const base = 'http://127.0.0.1:' + server.address().port + '/api/challenges'
    const first = await fixtureFetch(base + '?limit=50')
    assert.equal(first.status, 200)
    const list = await first.json()
    assert.equal(list.pagination.total, 51)
    assert.equal(list.challenges.length, 50)
    assert.ok(list.challenges.every(row => !('expectedAnswer' in row) && !('explanation' in row)))
    const next = await fixtureFetch(base + '?page=2&limit=50')
    assert.equal((await next.json()).challenges.length, 1)
    const detail = await fixtureFetch(base + '/' + challengeBank[0].challengeId)
    const body = await detail.json()
    assert.equal(detail.status, 200)
    assert.ok(!('expectedAnswer' in body.challenge) && !('explanation' in body.challenge))
    assert.equal((await fixtureFetch(base + '?module=cpu-scheduling&difficulty=hard')).status, 200)
  } finally {
    await stopFixtureServer(server)
  }
}

async function verifyChallengeAttempts(database) {
  const origin = 'http://localhost:5173'
  const auth = { secret: randomBytes(32), seconds: 3600, secure: false }
  const server = await startFixtureServer(createApp({ origins: [origin], database, auth }))
  const users = []
  const submissions = []
  try {
    const base = 'http://127.0.0.1:' + server.address().port + '/api'
    async function call(method, path, body, cookie = '') {
      const response = await fixtureFetch(base + path, { method,
        headers: { origin, cookie, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body) })
      return { status: response.status, body: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] }
    }
    const sessions = []
    for (let i = 0; i < 2; i++) {
      const registered = await call('POST', '/auth/register', { name: 'Disposable Student',
        email: randomUUID() + '@example.invalid', password: randomUUID() })
      assert.equal(registered.status, 201)
      users.push(new mongoose.Types.ObjectId(registered.body.user.id))
      sessions.push(registered.cookie)
    }
    const challenge = await Challenge.findOne({ challengeId: 'cpu-fcfs-easy' }).select('+expectedAnswer +explanation +objective +sequenceMode')
    assert.equal(challengeRevision(challenge).length, 64)
    const firstId = randomUUID(); submissions.push(firstId)
    const payload = { answer: { type: 'number', value: challenge.expectedAnswer }, submissionId: firstId }
    const simultaneous = await Promise.all([
      call('POST', '/challenges/cpu-fcfs-easy/attempts', payload, sessions[0]),
      call('POST', '/challenges/cpu-fcfs-easy/attempts', payload, sessions[0]),
    ])
    assert.deepEqual(simultaneous.map(row => row.status).sort(), [200, 201])
    assert.equal(simultaneous[0].body.attempt.id, simultaneous[1].body.attempt.id)
    assert.equal((await ChallengeAttempt.countDocuments({ userId: users[0], submissionId: firstId })), 1)
    const stored = await ChallengeAttempt.findOne({ userId: users[0], submissionId: firstId })
    assert.equal(stored.score, challenge.points)
    assert.equal(stored.revision, challengeRevision(challenge))
    assert.ok(stored.feedbackSnapshot.steps.length)
    const wrongId = randomUUID(); submissions.push(wrongId)
    const wrong = await call('POST', '/challenges/cpu-fcfs-easy/attempts',
      { answer: { type: 'number', value: challenge.expectedAnswer + 1 }, submissionId: wrongId }, sessions[0])
    assert.equal(wrong.status, 201)
    assert.equal(wrong.body.attempt.score, 0)
    assert.equal(wrong.body.progress.bestScore, challenge.points)
    assert.equal((await call('GET', '/attempts/' + stored.id, undefined, sessions[1])).status, 404)
    assert.equal((await call('GET', '/attempts', undefined, sessions[1])).body.pagination.total, 0)
    const own = await call('GET', '/attempts/' + stored.id, undefined, sessions[0])
    assert.equal(own.body.attempt.feedback.correctAnswer, challenge.expectedAnswer)
    await Challenge.updateOne({ _id: challenge._id }, { isActive: false })
    assert.equal((await call('GET', '/challenges/cpu-fcfs-easy')).status, 404)
    assert.equal((await call('GET', '/attempts/' + stored.id, undefined, sessions[0])).status, 200)
    await Challenge.updateOne({ _id: challenge._id }, { isActive: true })
  } finally {
    await stopFixtureServer(server)
    await ChallengeAttempt.deleteMany({ userId: { $in: users }, submissionId: { $in: submissions } })
    await User.deleteMany({ _id: { $in: users } })
    await Challenge.updateOne({ challengeId: 'cpu-fcfs-easy' }, { isActive: true })
  }
}

async function verifyStudentProgress(database) {
  const origin = 'http://localhost:5173'
  const auth = { secret: randomBytes(32), seconds: 3600, secure: false }
  const server = await startFixtureServer(createApp({ origins: [origin], database, auth }))
  const users = []
  const submissions = []
  const savedIds = []
  let challenge
  try {
    challenge = await Challenge.findOne({ challengeId: 'cpu-fcfs-easy' }).select('+expectedAnswer')
    assert.ok(challenge)
    const base = `http://127.0.0.1:${server.address().port}/api`
    async function call(method, path, body, cookie = '') {
      const response = await fixtureFetch(base + path, { method,
        headers: { origin, cookie, 'Content-Type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body) })
      return { status: response.status, value: await response.json(), cookie: response.headers.get('set-cookie')?.split(';')[0] }
    }
    const cookies = []
    for (let i = 0; i < 2; i++) {
      const response = await call('POST', '/auth/register', { name: 'Disposable Progress Student',
        email: randomUUID() + '@example.invalid', password: randomUUID() })
      assert.equal(response.status, 201)
      users.push(new mongoose.Types.ObjectId(response.value.user.id))
      cookies.push(response.cookie)
    }
    const newStudent = await call('GET', '/progress/dashboard', undefined, cookies[1])
    assert.equal(newStudent.status, 200)
    assert.equal(newStudent.value.overview.availableChallenges, 51)
    assert.equal(newStudent.value.overview.accuracyPercentage, null)
    for (const value of [challenge.expectedAnswer, challenge.expectedAnswer, challenge.expectedAnswer + 1]) {
      const submissionId = randomUUID(); submissions.push(submissionId)
      assert.equal((await call('POST', `/challenges/${challenge.challengeId}/attempts`,
        { answer: { type: 'number', value }, submissionId }, cookies[0])).status, 201)
    }
    const saved = await call('POST', '/simulations', examples[0], cookies[0])
    assert.equal(saved.status, 201)
    savedIds.push(saved.value.simulation.id)
    const progress = await call('GET', '/progress/dashboard', undefined, cookies[0])
    assert.equal(progress.status, 200)
    assert.equal(progress.value.overview.availableChallenges, 51)
    assert.equal(progress.value.overview.availablePoints, 1020)
    assert.equal(progress.value.overview.solvedChallenges, 1)
    assert.equal(progress.value.overview.earnedPoints, 10)
    assert.equal(progress.value.overview.totalAttempts, 3)
    assert.equal(progress.value.overview.correctAttempts, 2)
    assert.equal(progress.value.overview.incorrectAttempts, 1)
    assert.equal(progress.value.modules[0].earnedPoints, 10)
    assert.equal(progress.value.difficulties[0].solvedChallenges, 1)
    assert.ok(progress.value.recentActivity.some(row => row.type === 'simulation'))
    assert.equal(progress.value.recentSavedSimulations[0].id, saved.value.simulation.id)
    assert.equal((await call('GET', '/progress/dashboard', undefined, cookies[1])).value.overview.totalAttempts, 0)
    await Challenge.updateOne({ _id: challenge._id }, { isActive: false })
    const inactive = await call('GET', '/progress/dashboard', undefined, cookies[0])
    assert.equal(inactive.value.overview.availableChallenges, 50)
    assert.equal(inactive.value.overview.solvedChallenges, 0)
    assert.equal(inactive.value.overview.earnedPoints, 0)
    assert.equal(inactive.value.overview.totalAttempts, 3)
  } finally {
    if (challenge) await Challenge.updateOne({ _id: challenge._id }, { isActive: true })
    await stopFixtureServer(server)
    await ChallengeAttempt.deleteMany({ userId: { $in: users }, submissionId: { $in: submissions } })
    await SavedSimulation.deleteMany({ _id: { $in: savedIds }, userId: users[0] })
    await User.deleteMany({ _id: { $in: users } })
  }
}

test('live Atlas persistence in a dedicated empty database', {
  timeout: 300000,
  skip: uri ? false : 'Live testing is unconfigured. Set MONGODB_TEST_URI for a new authorized test database.',
}, async () => {
  const name = databaseName(uri)
  if (!uri.startsWith('mongodb+srv://') || !/^processlab_test_[a-f0-9]{16}$/.test(name)) {
    throw Error('Use an Atlas SRV URI with a dedicated processlab_test_<16 lowercase hex digits> database.')
  }
  if (new URL(uri).username !== 'processlab_test_user') {
    throw Error('Use the dedicated Atlas integration test user.')
  }

  const records = []
  let seedStarted = false
  async function insert(Model, data) {
    const doc = await Model.create(data)
    records.push(doc)
    return doc
  }

  let stage
  function begin(label) {
    stage = label
    console.log('Atlas stage: ' + label)
  }
  begin('connect and ping')
  try {
    await mongoose.connect(uri, { ...connectionOptions, dbName: name, socketTimeoutMS: 15000 })
    const db = mongoose.connection.db
    assert.equal(db.databaseName, name)
    assert.equal((await db.command({ ping: 1 }, { timeoutMS: 2000 })).ok, 1)
    begin('check for a fresh empty test database')
    assert.equal((await db.listCollections().toArray()).length, 0)
    begin('create and inspect indexes')
    for (const Model of [User, SavedSimulation, Challenge, ChallengeAttempt]) {
      await Model.createCollection()
      await Model.createIndexes()
      const indexes = await Model.collection.indexes()
      assert.ok(indexes.some(index => index.name === '_id_'))
      for (const [key, options] of Model.schema.indexes()) {
        const found = indexes.find(index => JSON.stringify(index.key) === JSON.stringify(key))
        assert.ok(found && Boolean(found.unique) === Boolean(options.unique))
        assert.deepEqual(found.partialFilterExpression, options.partialFilterExpression)
      }
    }

    begin('authentication through the HTTP API')
    await verifyAuthentication()
    begin('idempotent 51-record challenge seed and public API')
    seedStarted = true
    const firstSeed = await seedChallenges()
    const secondSeed = await seedChallenges()
    assert.equal(firstSeed.inserted, 51)
    assert.equal(secondSeed.unchanged, 51)
    await verifyChallengeCatalog(createDatabase(uri))
    begin('authenticated challenge attempts, idempotency and ownership')
    await verifyChallengeAttempts(createDatabase(uri))
    begin('student progress aggregation and cross-account isolation')
    await verifyStudentProgress(createDatabase(uri))
    begin('user validation, default projection and unique email')
    const data = { name: 'Test Student', email: randomUUID() + '@example.invalid', passwordHash: '$2b$12$' + 'x'.repeat(53) }
    const user = await insert(User, data)
    assert.equal((await User.findById(user.id)).passwordHash, undefined)
    assert.equal((await User.findById(user.id).select('+passwordHash')).passwordHash, data.passwordHash)
    await assert.rejects(insert(User, { ...data, email: data.email.toUpperCase() }), { code: 11000 })
    begin('save, retrieve and update a simulation')
    const simulation = { module: 'page-replacement', algorithm: 'FIFO', title: 'Fixture',
      configuration: { references: [0, 0, 1], frameCount: 2 } }
    const saved = await insert(SavedSimulation, { ...simulation, userId: user._id })
    const copy = await SavedSimulation.findById(saved.id)
    assert.ok(copy.userId.equals(user._id))
    assert.deepEqual(copy.configuration, simulation.configuration)
    copy.title = 'Updated'
    await copy.save()
    assert.equal((await SavedSimulation.findById(copy.id)).title, 'Updated')
    await assert.rejects(insert(SavedSimulation, { ...simulation, userId: user._id, configuration: {} }),
      mongoose.Error.ValidationError)

    begin('challenge projection and repeated attempts')
    const challenge = await insert(Challenge, { ...simulation, challengeId: 'atlas-test-page-faults', objective: 'metric', question: 'Faults?', difficulty: 'easy',
      answerType: 'number', numericPrecision: 0, expectedAnswer: 2, explanation: 'Two new pages.', points: 1 })
    const hidden = await Challenge.findById(challenge.id)
    assert.equal(hidden.expectedAnswer, undefined)
    assert.equal(hidden.explanation, undefined)
    const full = await Challenge.findById(challenge.id).select('+expectedAnswer +explanation')
    assert.equal(full.expectedAnswer, 2)
    assert.equal(full.explanation, challenge.explanation)
    const refs = { userId: user._id, challengeId: challenge._id }
    for (let i = 0; i < 2; i++) {
      await insert(ChallengeAttempt, { ...refs, submittedAnswer: { type: 'number', value: 2 },
        isCorrect: true, score: 1, maxScore: 1 })
    }
    const attempts = await ChallengeAttempt.find(refs)
    assert.equal(attempts.length, 2)
    assert.ok(attempts.every(a => a.challengeId.equals(challenge._id) && a.userId.equals(user._id)))
  } catch (error) {
    const code = Number.isInteger(error?.code) ? ` MongoDB error code: ${error.code}.` : ''
    const line = /atlas\.integration\.js:(\d+):\d+/.exec(error?.stack ?? '')?.[1]
    const location = line ? ` Integration test line ${line}.` : ''
    const statuses = /expected HTTP (\d{3}), received (\d{3})/.exec(error?.message ?? '')
    const result = statuses ? ` Expected HTTP ${statuses[1]}, received ${statuses[2]}.` : ''
    throw Error('Atlas verification failed during ' + stage + '.' + code + location + result)
  } finally {
    try {
      if (seedStarted) await Challenge.deleteMany({ challengeId: { $in: challengeBank.map(row => row.challengeId) } })
      for (const doc of records.reverse()) {
        const Model = doc.constructor
        assert.equal((await Model.deleteOne({ _id: doc._id })).deletedCount, 1)
        assert.equal(await Model.exists({ _id: doc._id }), null)
      }
    } catch {
      throw Error('Check disposable test records. Cleanup failed.')
    } finally {
      await mongoose.disconnect().catch(() => { throw Error('Test disconnect failed.') })
      assert.equal(mongoose.connection.readyState, 0)
    }
  }
})
