import mongoose from 'mongoose'

export function notFound(_request, response) {
  response.status(404).json({ error: 'Resource not found.' })
}

export function errorHandler(error, _request, response, next) {
  if (response.headersSent) return next(error)
  if (error.type === 'entity.too.large') return response.status(413).json({ error: 'Request too large.' })
  if (error.type === 'entity.parse.failed' || error instanceof mongoose.Error.ValidationError ||
      error instanceof mongoose.Error.CastError || error instanceof mongoose.Error.StrictModeError) {
    return response.status(400).json({ error: 'Invalid input.' })
  }
  if (error.code === 11000) return response.status(409).json({ error: 'Duplicate value.' })
  if (error instanceof mongoose.mongo.MongoNetworkError || error instanceof mongoose.mongo.MongoServerSelectionError ||
      error instanceof mongoose.Error.MongooseServerSelectionError || error instanceof mongoose.mongo.MongoNotConnectedError) {
    return response.status(503).json({ error: 'Database unavailable.' })
  }
  console.error('Unexpected API error.')
  response.status(500).json({ error: 'Internal server error.' })
}
