import assert from 'node:assert/strict'
import test from 'node:test'
import { setImmediate } from 'node:timers/promises'
import { fixtureFetch, startFixtureServer, stopFixtureServer } from './httpFixture.js'

test('HTTP fixture is ready after async setup and closes with an active request', async () => {
  let started
  const requestStarted = new Promise(resolve => { started = resolve })
  const server = await startFixtureServer((request, response) => {
    if (request.url === '/pending') started()
    else response.end('ready')
  })
  await setImmediate()
  const url = 'http://127.0.0.1:' + server.address().port
  try {
    assert.equal(await (await fixtureFetch(url)).text(), 'ready')
    const pending = assert.rejects(fixtureFetch(url + '/pending'))
    await requestStarted
    await stopFixtureServer(server)
    await pending
    assert.equal(server.listening, false)
  } finally {
    if (server.listening) await stopFixtureServer(server)
  }
})
