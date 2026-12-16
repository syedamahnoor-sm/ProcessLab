import test from 'node:test'
import assert from 'node:assert/strict'
import { challengeQueryUrl, challengeError, listChallenges, getChallenge } from './api.js'
import { challengeSequenceChoices, validateChallengeAnswer } from './validation.js'

test('challenge query construction includes only supplied search filters and pagination', () => {
  const url = challengeQueryUrl({ search: 'Disk & head', module: 'disk-scheduling', algorithm: 'SCAN', difficulty: 'hard', page: 2, limit: 12 })
  assert.equal(url.searchParams.get('search'), 'Disk & head')
  assert.equal(url.searchParams.get('algorithm'), 'SCAN')
  assert.equal(url.searchParams.get('page'), '2')
})

test('numerical answers accept zero and finite decimals and reject malformed notation', () => {
  const integer = { answerType: 'number', numericPrecision: 0 }
  assert.deepEqual(validateChallengeAnswer(integer, '0'), { valid: true, answer: { type: 'number', value: 0 } })
  assert.equal(validateChallengeAnswer(integer, '1.5').valid, false)
  for (const value of ['', 'NaN', 'Infinity', '1e3', '0x10', '--1']) assert.equal(validateChallengeAnswer(integer, value).valid, false)
  const decimal = { answerType: 'number', numericPrecision: 2 }
  assert.equal(validateChallengeAnswer(decimal, '29.50').answer.value, 29.5)
  assert.equal(validateChallengeAnswer(decimal, '29.501').valid, false)
})

test('choice and safety answers require one supported option', () => {
  const choice = { answerType: 'option', options: [{ id: 'b1' }, { id: 'b2' }] }
  assert.equal(validateChallengeAnswer(choice, 'b2').valid, true)
  assert.equal(validateChallengeAnswer(choice, 'b3').valid, false)
  assert.equal(validateChallengeAnswer({ answerType: 'safety' }, 'unsafe').answer.value, 'unsafe')
  assert.equal(validateChallengeAnswer({ answerType: 'safety' }, 'deadlocked').valid, false)
})

test('ordered sequences enforce length, identifiers and duplicate policy', () => {
  const challenge = { answerType: 'sequence', module: 'disk-scheduling', sequenceLength: 2,
    allowRepeated: false, configuration: { queue: [10, 20] } }
  assert.deepEqual(challengeSequenceChoices(challenge), ['R1', 'R2'])
  assert.deepEqual(validateChallengeAnswer(challenge, ['R2', 'R1']).answer.value, ['R2', 'R1'])
  assert.equal(validateChallengeAnswer(challenge, ['R1']).valid, false)
  assert.equal(validateChallengeAnswer(challenge, ['R1', 'R1']).valid, false)
  assert.equal(validateChallengeAnswer(challenge, ['P1', 'P2']).valid, false)
  assert.equal(validateChallengeAnswer({ ...challenge, allowRepeated: true }, ['R1', 'R1']).valid, true)
})

test('public error mapping remains generic and database outage is distinguished', () => {
  assert.match(challengeError(503).message, /temporarily unavailable/)
  assert.match(challengeError(404).message, /not available/)
  assert.doesNotMatch(challengeError(0).message, /Mongo|expectedAnswer|explanation/)
})

test('challenge list sends bounded filters with credentials and rejects private response fields', async t => {
  let captured
  const good = { id: 'cpu-fcfs-easy', title: 'FCFS basics', module: 'cpu-scheduling', algorithm: 'FCFS', difficulty: 'easy', answerType: 'number', points: 10 }
  const coverage = ['cpu-scheduling', 'memory-allocation', 'page-replacement', 'deadlock-avoidance', 'disk-scheduling'].map(module => ({ module, count: 1 }))
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    captured = { url: String(url), options }
    return new Response(JSON.stringify({ challenges: [good], coverage, pagination: { page: 1, limit: 12, total: 1, totalPages: 1 } }), { status: 200 })
  })
  await listChallenges({ module: 'cpu-scheduling', page: 1, limit: 12 })
  assert.match(captured.url, /module=cpu-scheduling/)
  assert.equal(captured.options.credentials, 'include')
  t.mock.restoreAll()
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ challenges: [{ ...good, expectedAnswer: 3 }], coverage, pagination: { page: 1, limit: 12, total: 1, totalPages: 1 } }), { status: 200 }))
  await assert.rejects(listChallenges(), /service could not be reached/)
})

test('challenge detail accepts public workspace fields but rejects answer-key metadata', async t => {
  const challenge = { id: 'cpu-fcfs-easy', title: 'FCFS basics', module: 'cpu-scheduling', algorithm: 'FCFS', difficulty: 'easy',
    answerType: 'number', points: 10, question: 'Calculate an average.', configuration: { processes: [{ id: 'P1', arrivalTime: 0, burstTime: 1 }] },
    options: [], sequenceLength: null, allowRepeated: false, numericPrecision: 2 }
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ challenge }), { status: 200 }))
  assert.equal((await getChallenge('cpu-fcfs-easy')).configuration.processes[0].id, 'P1')
  t.mock.restoreAll()
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({ challenge: { ...challenge, expectedAnswer: 0 } }), { status: 200 }))
  await assert.rejects(getChallenge('cpu-fcfs-easy'), /service could not be reached/)
})
