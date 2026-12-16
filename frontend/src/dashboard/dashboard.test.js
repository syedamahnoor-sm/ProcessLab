import test from 'node:test'
import assert from 'node:assert/strict'
import { simulatorModules } from '../modules.js'
import { formatPercentage, getDashboard, progressError, validDashboard } from './api.js'

const modules = simulatorModules.map(item => ({ module: item.path.split('/').at(-1), availableChallenges: 0,
  solvedChallenges: 0, availablePoints: 0, earnedPoints: 0, completionPercentage: null,
  totalAttempts: 0, correctAttempts: 0, incorrectAttempts: 0, accuracyPercentage: null }))
const difficulties = ['easy', 'medium', 'hard'].map(difficulty => ({ difficulty, availableChallenges: 0,
  solvedChallenges: 0, availablePoints: 0, earnedPoints: 0, completionPercentage: null }))
const empty = { overview: { availableChallenges: 0, solvedChallenges: 0, availablePoints: 0,
  earnedPoints: 0, completionPercentage: null, totalAttempts: 0, correctAttempts: 0,
  incorrectAttempts: 0, accuracyPercentage: null }, modules, difficulties,
  recentActivity: [], recentSavedSimulations: [], recommendations: [] }

test('empty and recorded progress validate without inventing accuracy', () => {
  assert.equal(validDashboard(empty), true)
  const data = structuredClone(empty)
  data.overview = { availableChallenges: 1, solvedChallenges: 1, availablePoints: 10,
    earnedPoints: 10, completionPercentage: 100, totalAttempts: 2, correctAttempts: 1,
    incorrectAttempts: 1, accuracyPercentage: 50 }
  Object.assign(data.modules[0], data.overview)
  Object.assign(data.difficulties[0], { availableChallenges: 1, solvedChallenges: 1,
    availablePoints: 10, earnedPoints: 10, completionPercentage: 100 })
  data.recommendations = [{ title: 'Review', reason: 'All solved.', path: '/simulators/cpu-scheduling' }]
  assert.equal(validDashboard(data), true)
  assert.equal(validDashboard({ ...data, overview: { ...data.overview, earnedPoints: 11 } }), false)
  assert.equal(validDashboard({ ...data, overview: { ...data.overview, accuracyPercentage: 0 } }), false)
  assert.equal(validDashboard({ ...data, recommendations: [{ title: 'Unsafe', reason: 'No', path: '//evil.example' }] }), false)
  assert.equal(formatPercentage(null), 'Unavailable')
  assert.equal(formatPercentage(2 / 3 * 100), '66.7%')
})

test('dashboard request is credentialed and rejects network, unavailable and malformed responses', async t => {
  let sent
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    sent = { url: String(url), options }
    return new Response(JSON.stringify(empty), { status: 200 })
  })
  assert.deepEqual(await getDashboard(), empty)
  assert.match(sent.url, /\/api\/progress\/dashboard$/)
  assert.equal(sent.options.credentials, 'include')
  assert.equal(sent.options.cache, 'no-store')
  t.mock.restoreAll()
  t.mock.method(globalThis, 'fetch', async () => new Response(JSON.stringify({}), { status: 200 }))
  await assert.rejects(getDashboard(), /Unable to load/)
  t.mock.restoreAll()
  t.mock.method(globalThis, 'fetch', async () => new Response('{}', { status: 503 }))
  await assert.rejects(getDashboard(), /temporarily unavailable/)
  t.mock.restoreAll()
  t.mock.method(globalThis, 'fetch', async () => { throw Error('network') })
  await assert.rejects(getDashboard(), /Unable to load/)
  assert.equal(progressError(401).status, 401)
})
