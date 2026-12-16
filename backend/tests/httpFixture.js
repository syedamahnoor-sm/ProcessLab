import { once } from 'node:events'
import { createServer } from 'node:http'

export async function stopFixtureServer(server) {
  const signal = AbortSignal.timeout(5000)
  const closed = once(server, 'close', { signal })
  server.close()
  server.closeAllConnections()
  try {
    await closed
  } catch {
    throw Error('Fixture HTTP shutdown failed or exceeded five seconds.')
  }
}

export async function startFixtureServer(app) {
  const server = createServer(app)
  const listening = once(server, 'listening', { signal: AbortSignal.timeout(5000) })
  try {
    server.listen(0, '127.0.0.1')
    await listening
    return server
  } catch {
    await stopFixtureServer(server)
    throw Error('Fixture HTTP startup failed or exceeded five seconds.')
  }
}

export function fixtureFetch(url, options) {
  return fetch(url, { ...options, signal: AbortSignal.timeout(15000) })
}
