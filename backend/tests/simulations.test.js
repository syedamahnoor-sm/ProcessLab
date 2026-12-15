import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { createApp } from '../src/app.js'
import User from '../src/models/User.js'
import { signToken } from '../src/utils/token.js'
import { simulationStore } from './simulationStore.js'
import { examples } from './fixtures.js'

const origin = 'http://localhost:5173'
async function setup(t) {
  const auth = { secret: randomBytes(32), seconds: 3600 }
  const accounts = [new User(), new User()]
  const users = { findById: id => ({ select: () => accounts.find(user => user.id === id) }) }
  const database = { ready: async () => true }
  const records = simulationStore()
  const server = createApp({ auth, database, users, records, origins: [origin] }).listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  t.after(() => server.close())
  const tokens = accounts.map(user => signToken(user.id, auth))
  async function call(method, path = '', body, token = tokens[0], source = origin) {
    const response = await fetch('http://127.0.0.1:' + server.address().port + '/api/simulations' + path, {
      method, body: method === 'GET' ? undefined : JSON.stringify(body),
      headers: { origin: source, cookie: 'processlab_session=' + token, 'Content-Type': 'application/json' },
    })
    assert.match(response.headers.get('cache-control'), /no-store/)
    const text = await response.text()
    assert.doesNotMatch(text, /userId|passwordHash|session|secret|_id|__v/)
    return { ...JSON.parse(text), status: response.status }
  }
  return { call, database, tokens, accounts, auth, records }
}

test('all five normalized configurations persist through the double and project metadata', async t => {
  const { call } = await setup(t)
  for (const input of examples) {
    const { status, simulation } = await call('POST', '', input)
    assert.equal(status, 201)
    assert.equal(simulation.schemaVersion, 1)
    assert.deepEqual(simulation.configuration, input.configuration)
    assert.deepEqual((await call('GET', '/' + simulation.id)).simulation, simulation)
  }
  const list = await call('GET')
  assert.deepEqual(list.pagination, { page: 1, limit: 12, total: 5, totalPages: 1 })
  assert.ok(list.simulations.every(item => item.summary && !item.configuration))
})

test('ownership and identity remain scoped for every operation', async t => {
  const { call, tokens, accounts } = await setup(t)
  const input = examples[2]
  const { simulation } = await call('POST', '', input, tokens[1])
  const path = '/' + simulation.id
  assert.deepEqual((await call('GET')).simulations, [])
  for (const [method, body] of [['GET'], ['PATCH', { title: 'New' }], ['PATCH', { algorithm: 'LRU' }], ['DELETE']]) {
    assert.equal((await call(method, path, body)).status, 404)
  }
  assert.equal((await call('POST', '', { ...input, userId: accounts[1].id })).status, 400)
  assert.deepEqual((await call('GET', path, undefined, tokens[1])).simulation, simulation)
  assert.equal((await call('DELETE', path, undefined, tokens[1])).deleted, true)
  for (const method of ['DELETE', 'GET', 'PATCH']) {
    assert.equal((await call(method, path, {}, tokens[1])).status, 404)
    assert.equal((await call(method, '/bad', {})).status, 400)
  }
})

test('allowlists, complete validation on patch and immutable metadata', async t => {
  const { call } = await setup(t)
  const input = { ...examples[0], algorithm: 'FCFS', configuration: { processes: examples[0].configuration.processes } }
  const { simulation } = await call('POST', '', input)
  const path = '/' + simulation.id
  for (const fields of [{ title: ' ' }, { title: 'x'.repeat(121) }, { module: 'bad' }, { algorithm: 'FIFO' },
    { configuration: { ...input.configuration, snapshots: [] } }, { configuration: { ...input.configuration, quantum: '2' } },
    { $set: {} }, { userId: simulation.id }, { _id: simulation.id }, { schemaVersion: 1 }, { createdAt: 0 }, { updatedAt: 1 }]) {
    assert.equal((await call('POST', '', { ...input, ...fields })).status, 400)
    assert.equal((await call('PATCH', path, fields)).status, 400)
  }
  for (const body of [{}, { module: input.module }, { algorithm: 'Round Robin' }]) {
    assert.equal((await call('PATCH', path, body)).status, 400)
  }
  const renamed = (await call('PATCH', path, { title: ' New ' })).simulation
  assert.equal(renamed.title, 'New')
  assert.deepEqual(renamed.configuration, input.configuration)
  const updated = (await call('PATCH', path, { algorithm: 'Round Robin', configuration: examples[0].configuration })).simulation
  assert.equal(updated.algorithm, 'Round Robin')
  assert.equal(updated.createdAt, simulation.createdAt)
  assert.equal(updated.id, simulation.id)
})

test('literal search, module and policy filters, bounded pagination and stable sorting', async t => {
  const { call } = await setup(t)
  for (const title of ['B.*', 'A', 'A']) await call('POST', '', { ...examples[2], title })
  await call('POST', '', examples[0])
  const list = await call('GET', '?module=page-replacement&algorithm=FIFO&sort=az&limit=2')
  assert.deepEqual(list.pagination, { page: 1, limit: 2, total: 3, totalPages: 2 })
  assert.ok(list.simulations[0].id < list.simulations[1].id)
  assert.equal((await call('GET', '?sort=az&page=2&limit=2')).simulations[0].title, 'B.*')
  assert.equal((await call('GET', '?search=.*')).pagination.total, 1)
  assert.equal((await call('GET', '?sort=za')).simulations[0].title, 'CPU')
  assert.equal((await call('GET', '?sort=oldest')).simulations[0].title, 'B.*')
  assert.equal((await call('GET', '?sort=newest&limit=50')).simulations[0].title, 'CPU')
  for (const query of ['limit=51', 'page=0', 'page=1e2', 'sort=constructor', 'search=a&search=b',
    'module[$ne]=disk', 'search=' + 'a'.repeat(121), 'module=cpu-scheduling&algorithm=FIFO', 'userId=x']) {
    assert.equal((await call('GET', '?' + query)).status, 400)
  }
})

test('real JWT checks, mutation origins, outages and sanitized errors', async t => {
  const { call, database, tokens, accounts, auth, records } = await setup(t)
  const expired = signToken(accounts[0].id, { ...auth, seconds: -1 })
  for (const token of ['', 'invalid', expired]) assert.equal((await call('GET', '', undefined, token)).status, 401)
  accounts.pop()
  assert.equal((await call('GET', '', undefined, tokens[1])).status, 401)
  for (const method of ['POST', 'PATCH', 'DELETE']) {
    assert.equal((await call(method, method === 'POST' ? '' : '/' + accounts[0].id, {}, tokens[0], 'https://other.invalid')).status, 403)
  }
  records.create = () => { throw Error('secret') }
  assert.equal((await call('POST', '', examples[0])).status, 500)
  database.ready = async () => false
  assert.equal((await call('POST', '', examples[0])).status, 503)
  assert.equal((await call('GET')).status, 503)
})
