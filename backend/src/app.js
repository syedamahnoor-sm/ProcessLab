import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import { authRoutes } from './routes/authRoutes.js'
import { simulationRoutes } from './routes/simulationRoutes.js'
import { challengeRoutes } from './routes/challengeRoutes.js'
import { attemptRoutes } from './routes/attemptRoutes.js'
import { progressRoutes } from './routes/progressRoutes.js'
import { healthRoutes } from './routes/healthRoutes.js'
import { errorHandler, notFound } from './middleware/errorHandler.js'

export function createApp({ origins = [], database = { ready: async () => false }, auth = {}, users, records, challenges, attempts } = {}) {
  const app = express()
  app.use(helmet())
  app.use(cors({ origin: origins, credentials: true }))
  app.use(cookieParser())
  app.use(express.json({ limit: '100kb' }))
  app.use('/api/health', healthRoutes(database))
  app.use('/api/auth', authRoutes({ origins, database, auth, users }))
  app.use('/api/simulations', simulationRoutes({ origins, database, auth, users, records }))
  app.use('/api/challenges', challengeRoutes({ origins, database, auth, users, records: challenges, attempts }))
  app.use('/api/attempts', attemptRoutes({ database, auth, users, challenges, attempts }))
  app.use('/api/progress', progressRoutes({ database, auth, users, challenges, attempts, records }))
  app.use(notFound)
  app.use(errorHandler)
  return app
}
