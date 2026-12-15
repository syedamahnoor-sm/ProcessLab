import test from 'node:test'
import assert from 'node:assert/strict'
import { normalize, restore, modules, validId, nextRowNumber } from './configuration.js'
import { validSimulation } from '../../../backend/src/utils/simulationValidation.js'
import { cpuSchedulers } from '../algorithms/cpuScheduling.js'
import { allocateMemory } from '../algorithms/memoryAllocation.js'
import { simulatePages } from '../algorithms/pageReplacement.js'
import { analyzeSafety } from '../algorithms/bankersAlgorithm.js'
import { simulateDisk } from '../algorithms/diskScheduling.js'
import { destination } from '../auth/validation.js'
import { createSimulation, updateSimulation, listSimulations, getSimulation, deleteSimulation } from './api.js'

const forms = {
  'cpu-scheduling': [{ quantum: '2', processes: [
    { id: 'P4', arrival: '0', burst: '3', priority: '0' },
    { id: 'P9', arrival: '8', burst: '1', priority: '1' },
  ] }],
  'memory-allocation': [{ blocks: [{ id: 'B3', size: '5' }],
    processes: [{ id: 'P1', size: '7' }, { id: 'P3', size: '2' }] }],
  'page-replacement': [{ text: '0, 3 0, 7 3', frames: '2' }],
  'deadlock-avoidance': [0, 1].map(n => ({ allocation: [[1, 0], [0, 1]], maximum: [[1, 1], [1, 1]],
    available: [n, 0], processCount: 2, resourceCount: 2 })),
  'disk-scheduling': ['left', 'right'].map(direction => ({ direction, queue: '50 50,20,80,50', maximum: '99', head: '50' })),
}

function run({ module, algorithm, configuration: c }, form) {
  switch (module) {
    case 'cpu-scheduling': return cpuSchedulers[algorithm](c.processes, c.quantum)
    case 'memory-allocation': return allocateMemory(algorithm, form.blocks, form.processes)
    case 'page-replacement': return simulatePages(algorithm, c.references, c.frameCount)
    case 'deadlock-avoidance': return analyzeSafety(form)
    case 'disk-scheduling': return simulateDisk(form)
  }
}

for (const [module, info] of Object.entries(modules)) {
  for (const algorithm of info.algorithms) {
    test(module + ' restores equivalent ' + algorithm + ' execution', () => {
      for (const input of forms[module]) {
        const form = { ...input, algorithm }
        const original = normalize(module, form)
        assert.ok(validSimulation(module, algorithm, original.configuration))
        const expected = run(original, form)
        const copy = JSON.parse(JSON.stringify({ ...original, schemaVersion: 1 }))
        const restored = restore(copy, module)
        const next = normalize(module, restored)
        assert.deepEqual(next, original)
        assert.deepEqual(run(next, restored), expected)
      }
    })
  }
}

const id = 'a'.repeat(24)
const record = { id, title: 'Pages', module: 'page-replacement', algorithm: 'FIFO', schemaVersion: 1,
  configuration: { references: [0, 0, 1], frameCount: 2 }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }

test('route, version and input validation preserve zeros and reject corruption', () => {
  assert.equal(validId('invalid'), false)
  assert.equal(nextRowNumber([{ id: 'P2' }, { id: 'P3' }], 'P', 2), 4)
  assert.equal(destination('/simulators/page-replacement'), '/simulators/page-replacement')
  const path = '/simulators/page-replacement?saved=' + id
  assert.equal(destination(path), path)
  assert.equal(destination(path + '&redirect=other'), '/dashboard')
  assert.deepEqual(restore(record, record.module), { algorithm: 'FIFO', text: '0, 0, 1', frames: '2' })
  assert.throws(() => restore(record, 'cpu-scheduling'))
  assert.throws(() => restore({ ...record, schemaVersion: 2 }, record.module))
  assert.throws(() => restore({ ...record, configuration: { ...record.configuration, frames: 1 } }, record.module))
  assert.equal(normalize(record.module, { algorithm: 'FIFO', text: '0,,1', frames: '2' }), null)
})

test('private API encodes filters, sends credentials and separates create, update and delete', async t => {
  const requests = []
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requests.push({ url, options })
    assert.equal(options.credentials, 'include')
    if (options.method === 'DELETE') return Response.json({ deleted: true })
    if (url.search) return Response.json({ simulations: [], pagination: { total: 0, page: 1, limit: 12, totalPages: 0 } })
    return Response.json({ simulation: record })
  })
  await listSimulations({ search: 'A & B', sort: 'az', module: '' })
  await createSimulation({ title: 'New' })
  await updateSimulation(id, { title: 'Rename' })
  await deleteSimulation(id)
  assert.equal(requests[0].url.search, '?search=A+%26+B&sort=az')
  assert.deepEqual(requests.map(r => r.options.method), ['GET', 'POST', 'PATCH', 'DELETE'])
  assert.equal(requests[1].url.pathname, '/api/simulations')
  assert.equal(requests[2].url.pathname, '/api/simulations/' + id)
})

test('invalid or expired responses fail without leaking diagnostics', async t => {
  let status
  t.mock.method(globalThis, 'fetch', async () => Response.json({ error: 'private' }, { status }))
  for (status of [200, 401, 404, 503]) {
    await assert.rejects(getSimulation(id), error => !error.message.includes('private') &&
      (status === 200 || error.status === status))
  }
  await assert.rejects(getSimulation('../bad'))
})
