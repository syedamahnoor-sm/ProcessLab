import test from 'node:test'
import assert from 'node:assert/strict'
import { validateForm, destination } from './validation.js'
import { authMessage, request } from './api.js'

test('required registration fields, email, confirmation and UTF-8 limits', () => {
  const data = { name: '', email: '', password: '', confirmPassword: '' }
  assert.deepEqual(Object.keys(validateForm(data, true)), Object.keys(data))
  const valid = { name: 'Student', email: 'test@example.invalid', password: 'a'.repeat(8), confirmPassword: 'a'.repeat(8) }
  assert.deepEqual(validateForm(valid, true), {})
  assert.deepEqual(validateForm({ email: valid.email, password: '\u00e9'.repeat(36) }, false), {})
  for (const [key, value] of Object.entries({ email: 'missing', password: '\u00e9'.repeat(37), confirmPassword: 'different' })) {
    assert.ok(validateForm({ ...valid, [key]: value }, true)[key])
  }
  assert.ok(validateForm({ ...valid, password: 'short' }, false).password)
})

test('only the private internal destination is restored', () => {
  assert.equal(destination('/saved-simulations'), '/saved-simulations')
  assert.equal(destination('/challenges/history'), '/challenges/history')
  assert.equal(destination('/challenges/cpu-fcfs-easy'), '/challenges/cpu-fcfs-easy')
  for (const path of [null, '//example.invalid', 'https://example.invalid', '/login', '/%2fexample.invalid']) {
    assert.equal(destination(path), '/dashboard')
  }
})

test('credentialed Fetch distinguishes guests, unavailable services, malformed data and verified responses', async t => {
  const user = { id: '1', name: 'Student', email: 'test@example.invalid' }
  let response
  t.mock.method(globalThis, 'fetch', async (_url, options) => {
    assert.equal(options.credentials, 'include')
    if (!response) throw Error('private')
    return response
  })
  assert.equal((await request('me')).status, 'error')
  response = Response.json({}, { status: 401 })
  assert.equal((await request('me')).status, 'guest')
  for (const status of [400, 401, 403, 409, 429, 503]) {
    response = Response.json({ error: 'private' }, { status })
    assert.equal((await request('login')).error, authMessage(status))
  }
  response = Response.json({})
  assert.equal((await request('me')).status, 'error')
  response = Response.json({ user: { ...user, extra: true } })
  assert.deepEqual(await request('me'), { status: 'authenticated', user })
})
