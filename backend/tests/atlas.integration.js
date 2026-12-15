import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import mongoose from 'mongoose'
import { databaseName } from '../src/config/env.js'
import { connectionOptions } from '../src/config/database.js'
import User from '../src/models/User.js'
import SavedSimulation from '../src/models/SavedSimulation.js'
import Challenge from '../src/models/Challenge.js'
import ChallengeAttempt from '../src/models/ChallengeAttempt.js'

const uri = process.env.MONGODB_TEST_URI

test('live Atlas persistence in a dedicated empty database', {
  skip: uri ? false : 'Live testing is unconfigured. Set MONGODB_TEST_URI for a new authorized test database.',
}, async () => {
  const name = databaseName(uri)
  if (!uri.startsWith('mongodb+srv://') || !/^processlab_test_[a-f0-9]{16}$/.test(name)) {
    throw Error('Use an Atlas SRV URI with a dedicated processlab_test_<16 lowercase hex digits> database.')
  }

  const records = []
  async function insert(Model, data) {
    const doc = await Model.create(data)
    records.push(doc)
    return doc
  }

  let stage = 'connect and ping'
  try {
    await mongoose.connect(uri, { ...connectionOptions, dbName: name })
    const db = mongoose.connection.db
    assert.equal(db.databaseName, name)
    assert.equal((await db.command({ ping: 1 }, { timeoutMS: 2000 })).ok, 1)
    stage = 'check for a fresh empty test database'
    assert.equal((await db.listCollections().toArray()).length, 0)
    stage = 'create and inspect indexes'
    for (const Model of [User, SavedSimulation, Challenge, ChallengeAttempt]) {
      await Model.createCollection()
      await Model.createIndexes()
      const indexes = await Model.collection.indexes()
      assert.ok(indexes.some(index => index.name === '_id_'))
      for (const [key, options] of Model.schema.indexes()) {
        const found = indexes.find(index => JSON.stringify(index.key) === JSON.stringify(key))
        assert.ok(found && Boolean(found.unique) === Boolean(options.unique))
      }
    }

    stage = 'user validation, default projection and unique email'
    const data = { name: 'Test Student', email: randomUUID() + '@example.invalid', passwordHash: '$2b$12$' + 'x'.repeat(53) }
    const user = await insert(User, data)
    assert.equal((await User.findById(user.id)).passwordHash, undefined)
    assert.equal((await User.findById(user.id).select('+passwordHash')).passwordHash, data.passwordHash)
    await assert.rejects(insert(User, { ...data, email: data.email.toUpperCase() }), { code: 11000 })
    stage = 'save, retrieve and update a simulation'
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

    stage = 'challenge projection and repeated attempts'
    const challenge = await insert(Challenge, { ...simulation, question: 'Faults?', difficulty: 'easy',
      answerType: 'number', expectedAnswer: 2, explanation: 'Two new pages.', points: 1 })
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
  } catch {
    throw Error('Atlas verification failed during ' + stage + '.')
  } finally {
    try {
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
