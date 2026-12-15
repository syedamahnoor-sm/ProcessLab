import mongoose from 'mongoose'

export const connectionOptions = {
  serverSelectionTimeoutMS: 5000,
  connectTimeoutMS: 5000,
  bufferCommands: false,
  autoIndex: false,
  autoCreate: false,
  tls: true,
}

export function createDatabase(uri, client = mongoose, initialize) {
  const connection = client.connection

  async function ready() {
    if (!uri || connection.readyState !== 1) return false
    try {
      const response = await connection.db.command({ ping: 1 }, { timeoutMS: 2000 })
      return response.ok === 1 && connection.readyState === 1
    } catch {
      return false
    }
  }

  async function connect() {
    if (!uri) return false
    try {
      await client.connect(uri, { ...connectionOptions, dbName: 'processlab' })
      if (await ready()) {
        if (initialize) await initialize()
        return true
      }
    } catch {
      // The caller reports a generic failure without driver or credential details.
    }
    await client.disconnect()
    return false
  }

  return { connect, ready, disconnect: () => client.disconnect() }
}
