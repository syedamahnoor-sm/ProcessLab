import mongoose from 'mongoose'

// Parsing constructs a driver client without opening a network connection.
export function databaseName(uri) {
  try {
    if (typeof uri !== 'string' || !/^mongodb(\+srv)?:\/\/[^/?#\s]+/.test(uri) || /[\s#]/.test(uri)) {
      throw new Error()
    }
    if (uri.split('?').length > 2) throw new Error()
    const options = new URLSearchParams(uri.split('?')[1])
    for (const [key, value] of options) {
      if (/^(tls|ssl)$/i.test(key) && value === 'true') continue
      if (!/^(appName|retryWrites|w|authSource|replicaSet|readPreference)$/i.test(key)) throw new Error()
    }
    return new mongoose.mongo.MongoClient(uri).options.dbName
  } catch {
    throw new Error('Invalid MongoDB URI or unsupported connection options.')
  }
}

function origin(value) {
  try {
    const url = new URL(value)
    if (['http:', 'https:'].includes(url.protocol) && !url.hostname.includes('*') &&
        value === url.origin) return url.origin
  } catch {
    // Never include the rejected URL in diagnostics.
  }
  throw new Error('CLIENT_ORIGIN must list exact HTTP or HTTPS origins.')
}

export function readEnv(env = process.env) {
  const port = env.PORT ?? '3000'
  const mode = env.NODE_ENV ?? 'development'
  const uri = env.MONGODB_URI ?? ''
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
    throw new Error('PORT must be an integer from 1 to 65535.')
  }
  if (!['development', 'test', 'production'].includes(mode)) throw new Error('Unsupported NODE_ENV.')
  const origins = (env.CLIENT_ORIGIN ?? env.FRONTEND_ORIGIN ?? 'http://localhost:5173')
    .split(',').map(value => origin(value.trim()))
  if (mode === 'production' && !uri) throw new Error('MONGODB_URI is required in production.')
  if (uri) databaseName(uri)
  return { port: Number(port), mode, origins, uri }
}
