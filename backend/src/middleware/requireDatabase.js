// Place this before future routes that require persistent storage.
export function requireDatabase(database) {
  return async (_request, response, next) => {
    if (await database.ready()) return next()
    response.status(503).json({ status: 'unavailable', database: 'disconnected' })
  }
}
