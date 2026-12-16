import mongoose from 'mongoose'
import { createApp } from './src/app.js'
import { readEnv } from './src/config/env.js'
import { createDatabase } from './src/config/database.js'
import User from './src/models/User.js'
import SavedSimulation from './src/models/SavedSimulation.js'
import ChallengeAttempt from './src/models/ChallengeAttempt.js'
import Challenge from './src/models/Challenge.js'

async function ensureIndexes() {
  for (const model of [User, SavedSimulation, Challenge, ChallengeAttempt]) {
    await model.createIndexes()
  }
}

export async function startServer(config, database = createDatabase(config.uri, mongoose, ensureIndexes)) {
  const connected = await database.connect()
  if (!connected && config.mode === 'production') throw new Error('Database unavailable.')
  if (!connected) console.warn(config.uri ? 'MongoDB unavailable. Check access and index permissions.' : 'MongoDB not configured.')

  const app = createApp({ origins: config.origins, auth: config.auth, database })
  const host = config.mode === 'production' ? '0.0.0.0' : '127.0.0.1'
  const listenerTimeout = new AbortController()
  const deadline = setTimeout(() => listenerTimeout.abort(), 5000)
  try {
    const server = await new Promise((resolve, reject) => {
      const listener = app.listen({ port: config.port, host, signal: listenerTimeout.signal }, error => {
        if (error) reject(error)
        else resolve(listener)
      })
      listenerTimeout.signal.addEventListener('abort', () => reject(new Error('HTTP listener timed out.')), { once: true })
    })
    return { server, close: () => closeServer(server, database) }
  } catch {
    await database.disconnect()
    throw new Error('HTTP listener failed.')
  } finally {
    clearTimeout(deadline)
  }
}

async function closeServer(server, database) {
  const deadline = setTimeout(() => server.closeAllConnections(), 5000)
  try {
    await new Promise(resolve => server.close(resolve))
    await database.disconnect()
  } finally {
    clearTimeout(deadline)
  }
}

async function main() {
  let config
  try {
    config = readEnv()
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
    return
  }
  mongoose.connection.on('connected', () => console.log('MongoDB connected.'))
  mongoose.connection.on('disconnected', () => console.warn('MongoDB disconnected.'))
  mongoose.connection.on('error', () => console.error('MongoDB connection error.'))
  const startupDeadline = setTimeout(() => {
    console.error('Startup timed out. Check database connectivity and API port.')
    process.exit(1)
  }, 45000)
  const { close } = await startServer(config).finally(() => clearTimeout(startupDeadline))
  console.log('ProcessLab API listening on port ' + config.port)
  let closing = false
  async function shutdown() {
    if (closing) return
    closing = true
    const deadline = setTimeout(() => process.exit(1), 10000)
    try {
      await close()
      clearTimeout(deadline)
    } catch {
      console.error('Shutdown failed.')
      process.exit(1)
    }
  }
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
}

if (import.meta.main) {
  main().catch(() => {
    console.error('Startup failed. Check database connectivity and API port.')
    process.exitCode = 1
  })
}
