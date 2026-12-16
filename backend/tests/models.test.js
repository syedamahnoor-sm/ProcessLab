import test from 'node:test'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import User from '../src/models/User.js'
import SavedSimulation from '../src/models/SavedSimulation.js'
import Challenge from '../src/models/Challenge.js'
import ChallengeAttempt from '../src/models/ChallengeAttempt.js'
import { algorithms } from '../src/utils/simulationValidation.js'
import { simulatorModules } from '../../frontend/src/modules.js'

const userId = new mongoose.Types.ObjectId()
const challengeId = new mongoose.Types.ObjectId()
const cpu = { processes: [{ id: 'P1', arrivalTime: 0, burstTime: 2, priority: 0 }], quantum: 1 }
const memory = { blocks: [{ id: 'B1', size: 20 }], processes: [{ id: 'P1', size: 21 }] }
const pages = { references: [0, 0, 9999], frameCount: 10 }
const matrices = { allocation: [[1, 0], [0, 1]], maximum: [[1, 1], [1, 1]],
  available: [0, 0], processCount: 2, resourceCount: 2 }
const disk = { queue: [0, 0, 1_000_000], head: 0, maximum: 1_000_000, direction: 'left' }
const examples = [cpu, memory, pages, matrices, disk]
const simulation = { title: 'Test', module: 'page-replacement', algorithm: 'FIFO', configuration: pages }
const challenge = { ...simulation, challengeId: 'page-faults-example', objective: 'metric', question: 'Faults?', difficulty: 'easy', explanation: 'Two pages.',
  answerType: 'number', numericPrecision: 0, expectedAnswer: 2, points: 5 }
const attempt = { userId, challengeId, submittedAnswer: { type: 'number', value: 2 },
  score: 5, maxScore: 5, isCorrect: true }

async function rejects(Model, base, overrides) {
  for (const changes of overrides) {
    await assert.rejects(new Model({ ...base, ...changes }).validate(), mongoose.Error.ValidationError)
  }
}

function protectedFields(doc, keys) {
  for (const key of keys) {
    assert.equal(doc.schema.path(key).options.select, false)
    assert.equal(Object.hasOwn(doc.toObject(), key), false)
    assert.equal(Object.hasOwn(JSON.parse(JSON.stringify(doc)), key), false)
  }
}

test('User normalizes identity and hides the required hash on direct construction', async () => {
  const data = { name: '  Example ', email: '  TEST@example.invalid ', passwordHash: '$2b$12$' + 'x'.repeat(53) }
  const doc = new User(data)
  await doc.validate()
  assert.equal(doc.name, 'Example')
  assert.equal(doc.email, 'test@example.invalid')
  protectedFields(doc, ['passwordHash'])
  await rejects(User, data, [{ name: 'x' }, { name: 'x'.repeat(81) }, { email: undefined },
    { email: 'incorrect' }, { passwordHash: undefined }, { passwordHash: 'plaintext' }])
})

test('stored inputs cover every current frontend route and policy', async () => {
  assert.deepEqual(Object.keys(algorithms), simulatorModules.map(item => item.path.split('/').at(-1)))
  for (const [i, module] of Object.keys(algorithms).entries()) {
    assert.deepEqual(algorithms[module], simulatorModules[i].algorithms)
    for (const algorithm of algorithms[module]) {
      const doc = new SavedSimulation({ userId, title: ' Test ', module, algorithm, configuration: examples[i] })
      await doc.validate()
      assert.equal(doc.schemaVersion, 1)
      assert.equal(doc.title, 'Test')
      assert.deepEqual(doc.configuration, examples[i])
    }
  }
})

test('saved inputs reject unsupported combinations, casts, missing fields and result data', async () => {
  await rejects(SavedSimulation, { ...simulation, userId }, [{ userId: 'invalid' }, { module: 'toString' },
    { algorithm: 'SCAN' }, { schemaVersion: '1' }, { configuration: undefined }, { title: ' ' },
    ...[{}, { snapshots: [] }, { frameCount: '2' }, { references: [Infinity] }, { references: [NaN] },
      { references: [10000] }, { references: Array(101).fill(0) }].map(fields =>
      ({ configuration: Object.keys(fields).length ? { ...pages, ...fields } : {} }))])
})

test('algorithm-specific limits reject missing priority, excessive slices, invalid rows and matrices', async () => {
  const row = cpu.processes[0]
  const invalid = [
    ['Round Robin', { quantum: undefined }, { processes: [{ ...row, burstTime: 2001 }] },
      { processes: [row, row] }, { processes: [{ ...row, timer: true }] }],
    ['First Fit', { blocks: [] }, { processes: Array(51).fill(memory.processes[0]) },
      { blocks: [{ id: 'B', size: '4' }] }, { processes: [{ id: 'P', size: 0 }] }],
    ['LRU', { frameCount: 11 }],
    ["Banker's Algorithm", { processCount: 11 }, { resourceCount: 7 }, { maximum: [[1]] },
      { allocation: [[1, 0], [0, 0]] }, { maximum: [[0, 1], [1, 1]] }, { available: [0, '1'] }],
    ['SCAN', { direction: undefined }, { maximum: 0 }, { queue: [-1] }, { head: '1' },
      { queue: Array(101).fill(1) }, { queue: [1000001] }],
  ]
  for (const [i, [algorithm, ...cases]] of invalid.entries()) {
    await rejects(SavedSimulation, { title: 'Test', userId, algorithm, module: Object.keys(algorithms)[i] },
      cases.map(changes => ({ configuration: { ...examples[i], ...changes } })))
  }
  await rejects(SavedSimulation, { title: 'Test', userId, algorithm: 'Priority Scheduling', module: 'cpu-scheduling' },
    [{ configuration: { processes: [{ ...row, priority: undefined }] } }])
})

test('challenge solutions are private and bounded by type', async () => {
  const doc = new Challenge(challenge)
  await doc.validate()
  protectedFields(doc, ['expectedAnswer', 'explanation', 'objective', 'sequenceMode', 'difficultyOrder'])
  assert.equal(doc.isActive, true)
  await rejects(Challenge, challenge, [{ difficulty: 'unknown' }, { answerType: 'any' },
    { expectedAnswer: '2' }, { expectedAnswer: Infinity }, { explanation: '' }, { points: 0 },
    { points: 1001 }, { points: 1.2 }, { points: '2' }, { algorithm: 'LOOK' }, { challengeId: 'Bad Slug' },
    { objective: 'anything' }, { options: [{ id: 'A', label: 'Only one' }] }])
})

test('attempts support four bounded answer shapes and enforce integer score limits', async () => {
  for (const [type, value] of [['number', 0], ['safety', 'unsafe'], ['sequence', [0, 9999]], ['option', 'A']]) {
    await new ChallengeAttempt({ ...attempt, submittedAnswer: { type, value } }).validate()
    await new Challenge({ ...challenge, objective: ({ number: 'metric', safety: 'safety', option: 'choice', sequence: 'sequence' })[type],
      answerType: type, expectedAnswer: value, numericPrecision: type === 'number' ? 0 : undefined,
      sequenceMode: type === 'sequence' ? 'exact' : undefined, sequenceLength: type === 'sequence' ? value.length : undefined,
      options: type === 'option' ? [{ id: 'A', label: 'First' }, { id: 'B', label: 'Second' }] : [] }).validate()
  }
  await rejects(ChallengeAttempt, attempt, [{ userId: undefined }, { challengeId: 'invalid' },
    { score: -1 }, { score: 6 }, { score: 1.1 }, { maxScore: 0 }, { isCorrect: 'true' },
    ...[{}, { type: 'option', value: 'x'.repeat(65) }, { type: 'sequence', value: [{}] },
      { type: 'sequence', value: Array(101).fill(1) }, { type: 'safety', value: 'maybe' },
      { type: 'number', value: 1, extra: {} }].map(submittedAnswer => ({ submittedAnswer }))])
})

test('unique email and owner indexes are declared, repeat attempts permitted', () => {
  assert.ok(User.schema.indexes().some(([keys, opts]) => keys.email === 1 && opts.unique))
  assert.deepEqual(SavedSimulation.schema.indexes()[0][0], { userId: 1, updatedAt: -1 })
  const indexes = ChallengeAttempt.schema.indexes()
  assert.deepEqual(indexes.map(([keys]) => keys), [{ userId: 1, createdAt: -1 }, { userId: 1, challengeId: 1 }, { userId: 1, submissionId: 1 }])
  assert.ok(indexes.slice(0, 2).every(([, options]) => !options.unique))
  assert.ok(indexes[2][1].unique)
  assert.deepEqual(indexes[2][1].partialFilterExpression, { submissionId: { $type: 'string' } })
})

test('challenge identifier and catalog query indexes are declared', () => {
  assert.ok(Challenge.schema.indexes().some(([keys, options]) => keys.challengeId === 1 && options.unique))
  assert.ok(Challenge.schema.indexes().some(([keys]) => keys.isActive === 1 && keys.module === 1 && keys.algorithm === 1 && keys.difficultyOrder === 1))
})
