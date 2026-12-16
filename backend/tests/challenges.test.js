import test from 'node:test'
import assert from 'node:assert/strict'
import { challengeBank, challengeBankSummary } from '../src/data/challengeBank.js'
import { seedChallenges, validateChallengeBank } from '../scripts/seedChallenges.js'
import { algorithms, validSimulation } from '../src/utils/simulationValidation.js'
import { challengeController } from '../src/controllers/challengeController.js'
import { challengeListOptions } from '../src/utils/challengeQuery.js'
import { createApp } from '../src/app.js'
import { cpuSchedulers } from '../../frontend/src/algorithms/cpuScheduling.js'
import { calculateCpuMetrics } from '../../frontend/src/algorithms/cpuMetrics.js'
import { allocateMemory } from '../../frontend/src/algorithms/memoryAllocation.js'
import { simulatePages } from '../../frontend/src/algorithms/pageReplacement.js'
import { analyzeSafety } from '../../frontend/src/algorithms/bankersAlgorithm.js'
import { simulateDisk } from '../../frontend/src/algorithms/diskScheduling.js'

test('curated bank contains 51 unique records, all 17 policies at each level and 1,020 possible points', async () => {
  assert.equal(challengeBank.length, 51)
  assert.equal(new Set(challengeBank.map(row => row.challengeId)).size, 51)
  assert.deepEqual(challengeBankSummary, { total: 51, byDifficulty: { easy: 17, medium: 17, hard: 17 }, possiblePoints: 1020 })
  for (const [module, policies] of Object.entries(algorithms)) {
    for (const policy of policies) {
      const rows = challengeBank.filter(row => row.module === module && row.algorithm === policy)
      assert.deepEqual(rows.map(row => row.difficulty), ['easy', 'medium', 'hard'])
      assert.ok(rows.every(row => row.points === ({ easy: 10, medium: 20, hard: 30 })[row.difficulty]))
    }
  }
  assert.equal((await validateChallengeBank()).valid, true)
})

test('all 51 expected answers match the existing simulator calculations', () => {
  for (const item of challengeBank) {
    assert.ok(validSimulation(item.module, item.algorithm, item.configuration), item.challengeId)
    let expected
    switch (item.module) {
      case 'cpu-scheduling': {
        const input = item.algorithm === 'Priority Scheduling' ? item.configuration.processes :
          item.configuration.processes.map(({ id, arrivalTime, burstTime }) => ({ id, arrivalTime, burstTime }))
        const result = cpuSchedulers[item.algorithm](input, item.configuration.quantum)
        expected = item.objective === 'sequence'
          ? [...result.completion].sort((a, b) => a.completionTime - b.completionTime).map(row => row.id)
          : Number(calculateCpuMetrics(result)[item.question.includes('average response') ? 'averageResponse' : 'averageWaiting'].toFixed(2))
        break
      }
      case 'memory-allocation': {
        const result = allocateMemory(item.algorithm, item.configuration.blocks, item.configuration.processes)
        if (item.answerType === 'option') expected = result.allocations[0].blockId?.toLowerCase() ?? 'none'
        else if (item.answerType === 'number') expected = result.allocations.filter(row => row.success).length
        else expected = result.allocations.filter(row => !row.success).map(row => row.processId)
        break
      }
      case 'page-replacement': {
        const result = simulatePages(item.algorithm, item.configuration.references, item.configuration.frameCount)
        if (item.answerType === 'option') {
          const evicted = result.decisions.find(row => row.evicted !== null).evicted
          expected = item.options.find(option => option.label === `Page ${evicted}`).id
        } else if (item.answerType === 'number') expected = result.faults
        else expected = result.decisions.filter(row => row.evicted !== null).map(row => row.evicted)
        break
      }
      case 'deadlock-avoidance': {
        const result = analyzeSafety(item.configuration)
        expected = item.answerType === 'sequence' ? result.safeSequence : result.safe ? 'safe' : 'unsafe'
        break
      }
      case 'disk-scheduling': {
        const result = simulateDisk({ ...item.configuration, queue: item.configuration.queue.join(', '), algorithm: item.algorithm })
        expected = item.answerType === 'number' ? result.totalMovement : item.answerType === 'option'
          ? result.serviceOrder[0].id.toLowerCase() : result.servicedIds
        break
      }
    }
    assert.deepEqual(item.expectedAnswer, expected, item.challengeId)
  }
})

test('question types are bounded and multiple choice has exactly one keyed option', () => {
  assert.ok(challengeBank.some(row => row.answerType === 'number'))
  assert.ok(challengeBank.some(row => row.answerType === 'option'))
  assert.ok(challengeBank.some(row => row.answerType === 'sequence'))
  assert.ok(challengeBank.some(row => row.answerType === 'safety'))
  for (const row of challengeBank) {
    assert.ok(row.question.length > 30, row.challengeId)
    assert.ok(row.explanation.length > 20, row.challengeId)
    assert.ok(row.answerType === 'option' ? row.options.length >= 2 && row.options.some(option => option.id === row.expectedAnswer) : row.options.length === 0)
    if (row.answerType === 'sequence') assert.ok(row.expectedAnswer.length === row.sequenceLength)
  }
  const bankersMedium = challengeBank.find(row => row.challengeId === 'bankers-medium')
  assert.equal(bankersMedium.sequenceMode, 'valid-safe-sequence')
  assert.ok(analyzeSafety(bankersMedium.configuration).safe)
})

test('representative answers also match independent hand calculations', () => {
  assert.equal(challengeBank.find(row => row.challengeId === 'cpu-fcfs-easy').expectedAnswer, 1.5)
  assert.equal(challengeBank.find(row => row.challengeId === 'memory-first-fit-easy').expectedAnswer, 'b1')
  assert.equal(challengeBank.find(row => row.challengeId === 'pages-fifo-easy').options.find(row => row.id === 'page-0').label, 'Page 1')
  assert.equal(challengeBank.find(row => row.challengeId === 'bankers-easy').expectedAnswer, 'safe')
  assert.equal(challengeBank.find(row => row.challengeId === 'disk-fcfs-easy').expectedAnswer, 48)
})

test('explicit seeding is idempotent and updates only its stable challenge identifiers', async () => {
  const rows = new Map()
  const copy = value => structuredClone(value)
  const model = {
    findOne({ challengeId }) {
      const row = rows.get(challengeId)
      return { select: async () => row ? {
        ...row,
        toObject() { return copy(row) },
        async save() { rows.set(challengeId, copy(Object.fromEntries(Object.entries(this).filter(([key]) => !['toObject', 'save'].includes(key))))) },
      } : null }
    },
    async create(data) { rows.set(data.challengeId, copy(data)) },
  }
  assert.deepEqual(await seedChallenges({ model }), { inserted: 51, updated: 0, unchanged: 0 })
  assert.deepEqual(await seedChallenges({ model }), { inserted: 0, updated: 0, unchanged: 51 })
  rows.get('cpu-fcfs-easy').title = 'Edited fixture'
  assert.deepEqual(await seedChallenges({ model }), { inserted: 0, updated: 1, unchanged: 50 })
})

test('challenge query filters are strict, bounded and escape literal search text', () => {
  const options = challengeListOptions({ search: 'a.*', module: 'disk-scheduling', algorithm: 'SCAN', difficulty: 'hard', page: '2', limit: '50', sort: 'title' })
  assert.equal(options.filter.title.$regex, 'a\\.\\*')
  assert.equal(options.filter.isActive, true)
  assert.deepEqual(options.sort, { title: 1, challengeId: 1 })
  for (const query of [{ limit: '51' }, { page: '0' }, { sort: '$where' }, { module: 'bad' },
    { module: 'cpu-scheduling', algorithm: 'SCAN' }, { 'difficulty[$ne]': 'easy' }, { search: ['x', 'y'] }]) {
    assert.equal(challengeListOptions(query), null)
  }
})

function response() {
  return { statusCode: 200, status(code) { this.statusCode = code; return this }, json(body) { this.body = body; return this } }
}

function recordsStore(rows) {
  function matched(filter) {
    return rows.filter(row => Object.entries(filter).every(([key, value]) => {
      if (key === 'title') return new RegExp(value.$regex, value.$options).test(row.title)
      return row[key] === value
    }))
  }
  return {
    countDocuments: async filter => matched(filter).length,
    find(filter) {
      let result = matched(filter)
      return { sort(spec) { const [[key, direction]] = Object.entries(spec); result.sort((a, b) => String(a[key]).localeCompare(String(b[key])) * direction); return this },
        skip(n) { result = result.slice(n); return this }, limit(n) { result = result.slice(0, n); return this }, lean: async () => structuredClone(result) }
    },
    async findOne(filter) { const row = rows.find(item => item.challengeId === filter.challengeId && item.isActive === filter.isActive); return row ? structuredClone(row) : null },
  }
}

test('public listing and detail use explicit allowlists even when storage returns private fields', async () => {
  const secret = challengeBank.map(row => ({ ...row, expectedAnswer: row.expectedAnswer, explanation: row.explanation, evaluator: { secret: true }, correctOption: row.expectedAnswer }))
  const controller = challengeController(recordsStore(secret))
  const list = response()
  await controller.list({ query: { module: 'cpu-scheduling', limit: '4' } }, list)
  assert.equal(list.body.pagination.total, 15)
  assert.equal(list.body.challenges.length, 4)
  assert.ok(list.body.challenges.every(row => !('expectedAnswer' in row) && !('explanation' in row) && !('options' in row)))
  assert.equal(list.body.coverage.length, 5)
  const item = secret[0]
  const detail = response()
  await controller.get({ params: { id: item.challengeId } }, detail)
  assert.equal(detail.body.challenge.id, item.challengeId)
  assert.ok(!('expectedAnswer' in detail.body.challenge) && !('explanation' in detail.body.challenge) && !('correctOption' in detail.body.challenge) && !('evaluator' in detail.body.challenge))
  for (const option of detail.body.challenge.options) assert.deepEqual(Object.keys(option).sort(), ['id', 'label'])
})

test('read-only challenge HTTP API enforces database readiness and strict routes', async t => {
  const database = { ready: async () => true }
  const store = recordsStore(challengeBank.map(row => ({ ...row, expectedAnswer: row.expectedAnswer, explanation: row.explanation })))
  const server = createApp({ database, challenges: store }).listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  t.after(() => server.close())
  const base = `http://127.0.0.1:${server.address().port}/api/challenges`
  let response = await fetch(base + '?module=cpu-scheduling&limit=5')
  assert.equal(response.status, 200)
  assert.equal((await response.json()).challenges.length, 5)
  response = await fetch(base + '/cpu-fcfs-easy')
  assert.equal(response.status, 200)
  const detail = await response.json()
  assert.ok(!('expectedAnswer' in detail.challenge) && !('explanation' in detail.challenge))
  response = await fetch(base + '/INVALID')
  assert.equal(response.status, 400)
  response = await fetch(base, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' })
  assert.equal(response.status, 404)
  database.ready = async () => false
  response = await fetch(base)
  assert.equal(response.status, 503)
  assert.deepEqual(await response.json(), { status: 'unavailable', database: 'disconnected' })
})
