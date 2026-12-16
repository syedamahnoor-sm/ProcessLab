import { Router } from 'express'
import Challenge from '../models/Challenge.js'
import ChallengeAttempt from '../models/ChallengeAttempt.js'
import User from '../models/User.js'
import { challengeController } from '../controllers/challengeController.js'
import { attemptController } from '../controllers/attemptController.js'
import { requireDatabase } from '../middleware/requireDatabase.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { trustedOrigin } from './authRoutes.js'

export function challengeRoutes({ origins = [], database, auth = {}, users = User, records = Challenge, attempts = ChallengeAttempt }) {
  const router = Router()
  const controller = challengeController(records)
  const attempt = attemptController(records, attempts)
  const privateRoute = requireAuth({ auth, database, users })
  const privateCache = (_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next() }
  router.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next() })
  router.param('id', (req, res, next, id) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id.length > 80) return res.status(400).json({ error: 'Invalid challenge identifier.' })
    next()
  })
  router.get('/', requireDatabase(database), controller.list)
  router.get('/progress', privateCache, privateRoute, attempt.catalogProgress)
  router.get('/:id/attempts', privateCache, privateRoute, attempt.byChallenge)
  router.post('/:id/attempts', privateCache, privateRoute, trustedOrigin(origins), attempt.submit)
  router.get('/:id', requireDatabase(database), controller.get)
  return router
}
