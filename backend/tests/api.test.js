import test from 'node:test'
import { randomBytes } from 'node:crypto'
import assert from 'node:assert/strict'
import mongoose from 'mongoose'
import { readEnv } from '../src/config/env.js'
import { createDatabase } from '../src/config/database.js'
import { createApp } from '../src/app.js'
import { startServer } from '../server.js'
import { errorHandler } from '../src/middleware/errorHandler.js'

const config = readEnv({})
const origin = 'http://localhost:5173'

test('development defaults and explicit production origins and URI formats', () => {
  assert.deepEqual(config, { port: 3000, mode: 'development', uri: '', origins: [origin],
    auth: { secret: null, seconds: 86400, secure: false } })
  for (const uri of ['mongodb://localhost/processlab', 'mongodb+srv://cluster.example.net/processlab?retryWrites=true&w=majority']) {
    const settings = readEnv({ NODE_ENV: 'production', JWT_SECRET: randomBytes(32).toString('hex'),
      CLIENT_ORIGIN: 'https://example.org,https://preview.example.org', MONGODB_URI: uri })
    assert.deepEqual(settings.origins, ['https://example.org', 'https://preview.example.org'])
  }
})

test('production rejects development origins and emits a host-only secure logout cookie', async t => {
  const env = { NODE_ENV: 'production', MONGODB_URI: 'mongodb://localhost/processlab',
    JWT_SECRET: randomBytes(32).toString('hex') }
  assert.throws(() => readEnv(env), /HTTPS origins/)
  assert.throws(() => readEnv({ ...env, CLIENT_ORIGIN: origin }), /HTTPS origins/)
  const settings = readEnv({ ...env, CLIENT_ORIGIN: 'https://example.org' })
  const database = { connect: async () => true, disconnect: async () => {} }
  const { server, close } = await startServer({ ...settings, port: 0 }, database)
  t.after(close)
  assert.equal(server.address().address, '0.0.0.0')
  const url = 'http://127.0.0.1:' + server.address().port + '/api/auth/logout'
  const accepted = await fetch(url, { method: 'POST', headers: { origin: settings.origins[0] } })
  assert.equal(accepted.status, 200)
  const cookie = accepted.headers.get('set-cookie')
  assert.match(cookie, /; Secure/)
  assert.match(cookie, /; HttpOnly/)
  assert.match(cookie, /; SameSite=Lax/)
  assert.match(cookie, /; Path=\//)
  assert.doesNotMatch(cookie, /; Domain=/i)
  const rejected = await fetch(url, { method: 'POST', headers: { origin } })
  assert.equal(rejected.status, 403)
  assert.equal(rejected.headers.get('set-cookie'), null)
})

test('unsafe settings fail with sanitized messages', () => {
  for (const [key, values] of Object.entries({
    PORT: ['0', '65536', '1e3', '1.1', ''], NODE_ENV: ['production', 'invalid'],
    CLIENT_ORIGIN: ['*', 'http://*.example.net', 'https://example.net/path', 'file:///tmp', ''],
    MONGODB_URI: ['https://example.net', 'mongodb://', 'mongodb://host/?tls=false',
      'mongodb+srv://user:private@example.net/?tlsAllowInvalidCertificates=true'],
  })) {
    for (const value of values) assert.throws(() => readEnv({ [key]: value }), e => !e.message.includes('private'))
  }
})

test('database double skips unconfigured connections, bounds ping and handles disconnects', async () => {
  let calls = 0
  const client = {
    connection: { readyState: 1, db: { async command(command, options) {
      calls++
      assert.deepEqual(command, { ping: 1 })
      assert.equal(options.timeoutMS, 2000)
      return { ok: 1 }
    } } },
    async connect(uri, options) {
      calls++
      assert.equal(options.dbName, 'processlab')
      assert.equal(options.bufferCommands, false)
      assert.equal(options.tls, true)
    },
    async disconnect() { this.connection.readyState = 0 },
  }
  const missing = createDatabase('', client)
  assert.equal(await missing.connect(), false)
  assert.equal(await missing.ready(), false)
  assert.equal(calls, 0)
  const db = createDatabase('double', client)
  assert.equal(await db.connect(), true)
  assert.equal(calls, 2)
  client.connection.db.command = async () => { throw Error('private') }
  assert.equal(await db.ready(), false)
  await db.disconnect()
  assert.equal(await db.ready(), false)
  client.connect = async () => { throw Error('private') }
  assert.equal(await db.connect(), false)
  await assert.rejects(startServer({ ...config, mode: 'production' }, db), /unavailable/)
})

test('importable app and explicit ready double, no implicit database connection', async t => {
  const app = createApp({ origins: [], database: { ready: async () => true } })
  assert.equal(mongoose.connection.readyState, 0)
  const server = app.listen(0, '127.0.0.1')
  t.after(() => server.close())
  await new Promise(resolve => server.once('listening', resolve))
  const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/health/ready')
  assert.equal(res.status, 200)
  assert.deepEqual(await res.json(), { status: 'ready', database: 'connected' })
})

test('development HTTP liveness, readiness, headers, CORS, errors and shutdown', async t => {
  const { server, close } = await startServer({ ...config, port: 0 })
  t.after(async () => {
    await close()
    assert.equal(server.listening, false)
  })
  const base = 'http://127.0.0.1:' + server.address().port + '/api/'
  const live = await fetch(base + 'health', { headers: { origin } })
  assert.equal(live.status, 200)
  assert.deepEqual(await live.json(), { status: 'ok' })
  assert.equal(live.headers.get('access-control-allow-origin'), origin)
  assert.equal(live.headers.get('x-content-type-options'), 'nosniff')
  const ready = await fetch(base + 'health/ready', { headers: { origin: 'https://other.example' } })
  assert.equal(ready.headers.get('access-control-allow-origin'), null)
  assert.equal(ready.status, 503)
  assert.deepEqual(await ready.json(), { status: 'unavailable', database: 'disconnected' })
  for (const [status, body] of [[404, '{}'], [400, '{private'], [413, 'private'.repeat(15000)]]) {
    const res = await fetch(base + 'unknown', { method: 'POST', body, headers: { 'Content-Type': 'application/json' } })
    assert.equal(res.status, status)
    assert.doesNotMatch(await res.text(), /private|stack/)
  }
})

test('central error responses suppress raw diagnostics', () => {
  for (const [code, error] of [[400, new mongoose.Error.ValidationError()],
    [400, new mongoose.Error.CastError('ObjectId', 'private', 'id')],
    [409, { code: 11000 }], [503, new mongoose.mongo.MongoNetworkError('private')], [500, Error('private')]]) {
    error.message = 'private'
    const response = {
      status(value) { this.code = value; return this },
      json(data) { this.body = data },
    }
    errorHandler(error, {}, response)
    assert.equal(response.code, code)
    assert.deepEqual(Object.keys(response.body), ['error'])
    assert.doesNotMatch(response.body.error, /private/)
  }
})
