import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { healthRoutes } from './routes/healthRoutes.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'

export function createApp({ origins = [], database = { ready: async () => false } } = {}) {
  const app = express()
  app.use(helmet())
  app.use(cors({ origin: origins }))
  app.use(express.json({ limit: '100kb' }))
  app.use('/api/health', healthRoutes(database))
  app.use(notFound)
  app.use(errorHandler)
  return app
}
