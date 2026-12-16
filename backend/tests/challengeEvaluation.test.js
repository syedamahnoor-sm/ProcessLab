import test from 'node:test'
import assert from 'node:assert/strict'
import { challengeBank } from '../src/data/challengeBank.js'
import { evaluateChallenge, normalizeChallengeAnswer } from '../src/utils/challengeEvaluation.js'
import ChallengeAttempt from '../src/models/ChallengeAttempt.js'

test('all 51 curated answers earn exactly their full points and produce bounded educational steps', () => {
  for (const row of challengeBank) {
    const before = structuredClone(row)
    const answer = { type: row.answerType, value: structuredClone(row.expectedAnswer) }
    const result = evaluateChallenge(row, answer)
    assert.ok(result, row.challengeId)
    assert.equal(result.isCorrect, true, row.challengeId)
    assert.equal(result.score, row.points, row.challengeId)
    assert.equal(result.maxScore, row.points)
    assert.ok(result.feedback.steps.length >= 1 && result.feedback.steps.length <= 100, row.challengeId)
    assert.ok(result.feedback.steps.every(step => step.length <= 300), row.challengeId)
    assert.ok(result.feedback.explanation.length > 20, row.challengeId)
    assert.deepEqual(row, before, row.challengeId)
    assert.deepEqual(answer.value, before.expectedAnswer, row.challengeId)
  }
})

test('structurally valid incorrect answers score zero and malformed answers are rejected', () => {
  let wrongChecks = 0
  for (const row of challengeBank) {
    const candidates = []
    if (row.answerType === 'number') candidates.push(row.expectedAnswer + 1)
    else if (row.answerType === 'option') candidates.push(...row.options.filter(option => option.id !== row.expectedAnswer).map(option => option.id))
    else if (row.answerType === 'safety') candidates.push(row.expectedAnswer === 'safe' ? 'unsafe' : 'safe')
    else if (row.sequenceMode !== 'valid-safe-sequence') {
      for (let i = 0; i < row.expectedAnswer.length; i++) {
        for (let j = i + 1; j < row.expectedAnswer.length; j++) {
          const swapped = [...row.expectedAnswer]; [swapped[i], swapped[j]] = [swapped[j], swapped[i]]
          candidates.push(swapped)
        }
      }
      if (row.expectedAnswer.length === 1) {
        const allowed = row.module === 'memory-allocation' ? row.configuration.processes.map(item => item.id) : []
        candidates.push(...allowed.filter(id => id !== row.expectedAnswer[0]).map(id => [id]))
      }
    }
    const wrong = candidates.map(value => evaluateChallenge(row, { type: row.answerType, value }))
      .find(result => result && !result.isCorrect)
    if (row.sequenceMode === 'valid-safe-sequence') assert.equal(wrong, undefined, 'All orders in this workload are feasible; a separate infeasible fixture is checked below.')
    else {
      assert.ok(wrong, `Expected a structurally valid incorrect answer for ${row.challengeId}`)
      assert.equal(wrong.score, 0, row.challengeId)
      wrongChecks++
    }
    assert.equal(evaluateChallenge(row, { type: row.answerType, value: {} }), null, row.challengeId)
    assert.equal(evaluateChallenge(row, { type: row.answerType, value: row.expectedAnswer, score: row.points }), null)
  }
  assert.equal(wrongChecks, 50)
})

test('Banker accepts alternative safe orders and explains the first shortage in a wrong order', () => {
  const base = challengeBank.find(row => row.challengeId === 'bankers-medium')
  const options = [base.expectedAnswer, [...base.expectedAnswer].reverse()]
  assert.ok(options.every(value => evaluateChallenge(base, { type: 'sequence', value }).isCorrect))
  const fixture = { ...base, configuration: { processCount: 3, resourceCount: 1,
    allocation: [[0], [0], [1]], maximum: [[0], [0], [2]], available: [0] },
    expectedAnswer: ['P0', 'P1', 'P2'] }
  const valid = evaluateChallenge(fixture, { type: 'sequence', value: ['P1', 'P0', 'P2'] })
  assert.equal(valid.isCorrect, false) // P2 still needs one more unit: this fixture is intentionally unsafe.
  assert.match(valid.feedback.steps.at(-1), /Shortfall: 1/)
  const feasible = { ...fixture, configuration: { ...fixture.configuration, available: [1] } }
  assert.equal(evaluateChallenge(feasible, { type: 'sequence', value: ['P1', 'P0', 'P2'] }).isCorrect, true)
  assert.equal(evaluateChallenge(feasible, { type: 'sequence', value: ['P0', 'P1', 'P2'] }).isCorrect, true)
  assert.equal(normalizeChallengeAnswer(feasible, { type: 'sequence', value: ['P0', 'P0', 'P2'] }), null)
})

test('number precision, zero, options and page identifiers use the documented answer types', () => {
  const number = challengeBank.find(row => row.answerType === 'number' && row.numericPrecision === 2)
  assert.ok(normalizeChallengeAnswer(number, { type: 'number', value: 0 }))
  assert.equal(normalizeChallengeAnswer(number, { type: 'number', value: 1.234 }), null)
  assert.equal(normalizeChallengeAnswer(number, { type: 'number', value: Infinity }), null)
  assert.equal(normalizeChallengeAnswer(number, { type: 'number', value: '1.2' }), null)
  const integer = challengeBank.find(row => row.answerType === 'number' && row.numericPrecision === 0)
  assert.equal(normalizeChallengeAnswer(integer, { type: 'number', value: 1.5 }), null)
  const option = challengeBank.find(row => row.answerType === 'option')
  assert.equal(normalizeChallengeAnswer(option, { type: 'option', value: 'unknown' }), null)
  const page = challengeBank.find(row => row.module === 'page-replacement' && row.answerType === 'sequence')
  const strings = page.expectedAnswer.map(String)
  assert.deepEqual(normalizeChallengeAnswer(page, { type: 'sequence', value: strings }).value, page.expectedAnswer)
  assert.throws(() => evaluateChallenge({ ...number, points: 11 }, { type: 'number', value: number.expectedAnswer }), /grading policy/)
})

test('attempt schema enforces full-or-zero score and declares scoped unique submission index', async () => {
  const base = { userId: '507f1f77bcf86cd799439011', challengeId: '507f1f77bcf86cd799439012',
    submittedAnswer: { type: 'number', value: 0 }, maxScore: 20, isCorrect: true, score: 20 }
  await new ChallengeAttempt(base).validate()
  await assert.rejects(new ChallengeAttempt({ ...base, score: 10 }).validate())
  await assert.rejects(new ChallengeAttempt({ ...base, isCorrect: false, score: 20 }).validate())
  assert.ok(ChallengeAttempt.schema.indexes().some(([keys, options]) =>
    keys.userId === 1 && keys.submissionId === 1 && options.unique && options.partialFilterExpression?.submissionId?.$type === 'string'))
})
