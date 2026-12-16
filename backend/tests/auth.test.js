import test from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import jwt from 'jsonwebtoken'
import User from '../src/models/User.js'
import { createApp } from '../src/app.js'
import { readEnv } from '../src/config/env.js'
import { hashPassword, matchesPassword, validPassword } from '../src/utils/password.js'
import { signToken, verifyToken } from '../src/utils/token.js'
import { validateAuth } from '../src/utils/authValidation.js'

const origin = 'http://localhost:5173'
const secret = randomBytes(32).toString('hex')
const { auth } = readEnv({ JWT_SECRET: secret })
const details = { name: '  Zo\u00eb Example ', email: ' TEST@example.invalid ', password: ' untrimmed passphrase ' }
const login = { email: details.email, password: details.password }

async function fixture(t, settings = auth) {
  // Only persistence and readiness are doubles. Queries return real Mongoose documents.
  let stored
  const database = { ready: async () => true }
  const users = {
    async create(data) {
      assert.deepEqual(Object.keys(data).sort(), ['email', 'name', 'passwordHash'])
      assert.match(data.passwordHash, /^\$2b\$12\$/)
      const doc = new User(data)
      await doc.validate()
      if (stored) throw Object.assign(Error('private'), { code: 11000 })
      stored = doc
      return doc
    },
    findOne({ email }) {
      return { select(fields) {
        assert.equal(fields, '+passwordHash')
        return stored?.email === email ? stored : null
      } }
    },
    findById(id) {
      return { select(fields) {
        assert.equal(fields, 'name email')
        return stored?.id === id ? stored : null
      } }
    },
  }
  const app = createApp({ origins: [origin], auth: settings, users, database })
  const server = app.listen(0, '127.0.0.1')
  await new Promise(resolve => server.once('listening', resolve))
  t.after(() => server.close())
  async function call(path, body, cookie = '', source = origin) {
    const res = await fetch('http://127.0.0.1:' + server.address().port + '/api/auth/' + path, {
      method: path === 'me' ? 'GET' : 'POST',
      headers: { 'Content-Type': 'application/json', cookie, origin: source },
      body: JSON.stringify(body),
    })
    const json = await res.json()
    assert.equal(res.headers.get('cache-control'), 'no-store')
    assert.doesNotMatch(JSON.stringify(json), /private|passwordHash|token|untrimmed|stack|\$2b\$/i)
    return { status: res.status, json, headers: res.headers, cookie: res.headers.get('set-cookie') }
  }
  return { call, database, users, remove() { stored = null } }
}

test('secret format, production requirements, secure cookie policy and bounded lifetime', () => {
  const production = { NODE_ENV: 'production', MONGODB_URI: 'mongodb://localhost/processlab',
    CLIENT_ORIGIN: 'https://example.org' }
  assert.throws(() => readEnv(production))
  for (const key of ['invalid', 'x'.repeat(64), secret.slice(2)]) assert.throws(() => readEnv({ JWT_SECRET: key }))
  for (const time of ['0h', '25h', '1d', '3600']) assert.throws(() => readEnv({ JWT_EXPIRES_IN: time }))
  const result = readEnv({ ...production, JWT_SECRET: secret, JWT_EXPIRES_IN: '1h' })
  assert.equal(result.auth.seconds, 3600)
  assert.equal(result.auth.secure, true)
})

test('actual cost-12 bcrypt uses independent salts, exact whitespace and Unicode byte limits', async () => {
  const password = '\u00e9'.repeat(36)
  const a = await hashPassword(password)
  const b = await hashPassword(password)
  assert.notEqual(a, password)
  assert.notEqual(a, b)
  assert.equal(await matchesPassword(password, b), true)
  assert.equal(await matchesPassword(password + 'a', b), false)
  await assert.rejects(hashPassword(password + 'a'))
  assert.equal(validPassword('\ud800'.repeat(8)), false)
  assert.equal(validPassword('x'.repeat(72)), true)
})

test('registration and login reject uncontrolled properties and malformed fields', () => {
  for (const data of [null, [], {}, { ...details, name: ' x ' }, { ...details, name: 'x'.repeat(81) },
    { ...details, email: 'x' }, { ...details, password: 'short' }, { ...details, password: 123 },
    { ...details, password: 'x'.repeat(73) }, { ...details, email: {} }]) {
    assert.ok(validateAuth(data, true).error)
  }
  for (const key of ['role', 'passwordHash', 'createdAt', 'userId', 'isAdmin', 'confirmPassword']) {
    assert.ok(validateAuth({ ...details, [key]: true }, true).error)
    assert.ok(validateAuth({ ...login, [key]: true }, false).error)
  }
})

test('registration race, cookie, public projection, login, restoration and deletion', async t => {
  const { call, remove } = await fixture(t)
  const responses = await Promise.all([call('register', details), call('register', details)])
  assert.deepEqual(responses.map(r => r.status).sort(), [201, 409])
  const { cookie, json, headers } = responses.find(r => r.status === 201)
  assert.equal(headers.get('access-control-allow-credentials'), 'true')
  assert.equal(headers.get('access-control-allow-origin'), origin)
  assert.match(cookie, /^processlab_session=.*Max-Age=86400; Path=\/;.*HttpOnly; SameSite=Lax/)
  assert.doesNotMatch(cookie, /Secure|Domain/)
  assert.deepEqual(json.user, { id: json.user.id, name: details.name.trim(), email: 'test@example.invalid' })
  const restored = await call('me', undefined, cookie.split(';')[0])
  assert.deepEqual(restored.json, { user: json.user })
  const success = await call('login', login)
  assert.equal(success.status, 200)
  assert.ok(success.cookie)
  assert.deepEqual(success.json.user, json.user)
  const wrong = await call('login', { ...login, password: login.password.trim() })
  const unknown = await call('login', { ...login, email: 'other@example.invalid' })
  assert.equal(wrong.status, 401)
  assert.equal(unknown.status, 401)
  assert.deepEqual(wrong.json, unknown.json)
  remove()
  assert.equal((await call('me', undefined, cookie.split(';')[0])).status, 401)
})

test('JWT verification enforces signature, algorithm, issuer, audience, expiry and subject', async t => {
  const { call } = await fixture(t)
  const sub = new User().id
  const payload = { sub, iss: 'processlab-api', aud: 'processlab-web', exp: Math.floor(Date.now() / 1000) + 300 }
  assert.equal(verifyToken(signToken(sub, auth), auth), sub)
  const { exp, ...withoutExpiry } = payload
  for (const token of ['bad', jwt.sign(payload, randomBytes(32)), jwt.sign(payload, auth.secret, { algorithm: 'HS512' }),
    jwt.sign(payload, null, { algorithm: 'none' }), jwt.sign(withoutExpiry, auth.secret),
    ...[{ exp: exp - 310 }, { iss: 'wrong' }, { aud: 'wrong' }, { sub: 'invalid' }]
      .map(change => jwt.sign({ ...payload, ...change }, auth.secret))]) {
    assert.throws(() => verifyToken(token, auth))
    assert.equal((await call('me', undefined, 'processlab_session=' + token)).status, 401)
  }
})

test('configuration and database outages fail closed while sign out remains idempotent', async t => {
  const missing = await fixture(t, readEnv({}).auth)
  const { call, database } = await fixture(t, { ...auth, secure: true })
  const result = await call('register', details)
  assert.match(result.cookie, /; Secure;/)
  database.ready = async () => false
  for (const action of ['register', 'login']) {
    assert.equal((await missing.call(action, details)).status, 503)
    assert.equal((await call(action, details)).status, 503)
  }
  assert.equal((await call('me')).status, 401)
  assert.equal((await call('me', undefined, result.cookie.split(';')[0])).status, 503)
  const expired = jwt.sign({}, auth.secret, { expiresIn: -1 })
  for (const cookie of ['processlab_session=' + expired, '', '']) {
    const response = await call('logout', undefined, cookie)
    assert.equal(response.status, 200)
    assert.match(response.cookie, /Path=\/; Expires=.*1970.*HttpOnly; Secure; SameSite=Lax/)
  }
})

test('untrusted origins are denied on every mutation, persistence errors sanitized', async t => {
  const { call, users } = await fixture(t)
  for (const path of ['register', 'login', 'logout']) {
    const denied = await call(path, {}, '', 'https://example.invalid')
    assert.equal(denied.status, 403)
    assert.equal(denied.headers.get('access-control-allow-origin'), null)
    assert.equal(denied.cookie, null)
  }
  users.findOne = () => { throw Error('private') }
  assert.equal((await call('login', login)).status, 500)
})

test('independent IP limits reject the eleventh failed login and registration', async t => {
  const { call } = await fixture(t)
  for (const path of ['login', 'register']) {
    for (let i = 0; i < 10; i++) assert.equal((await call(path, {})).status, 400)
    const limited = await call(path, {})
    assert.equal(limited.status, 429)
    assert.ok(limited.headers.has('retry-after'))
  }
})
