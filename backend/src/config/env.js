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
  if (mode === 'production' && (!env.CLIENT_ORIGIN || origins.some(value => !value.startsWith('https://')))) {
    throw new Error('CLIENT_ORIGIN must explicitly list HTTPS origins in production.')
  }
  if (uri) databaseName(uri)
  const key = env.JWT_SECRET ?? ''
  if ((mode === 'production' || key) && !/^[0-9a-f]{64}$/i.test(key)) {
    throw new Error('JWT_SECRET requires 32 random bytes encoded as 64 hex digits.')
  }
  const lifetime = /^([1-9]|1[0-9]|2[0-4])h$/.exec(env.JWT_EXPIRES_IN ?? '24h')
  if (!lifetime) throw new Error('JWT_EXPIRES_IN must be 1h through 24h.')
  const local = origins.every(value => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(value))
  const auth = {
    secret: key ? Buffer.from(key, 'hex') : null,
    seconds: Number(lifetime[1]) * 3600,
    secure: mode === 'production' || !local,
  }
  return { port: Number(port), mode, origins, uri, auth }
}
