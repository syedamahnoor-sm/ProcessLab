import { Router } from 'express'
import User from '../models/User.js'
import Challenge from '../models/Challenge.js'
import ChallengeAttempt from '../models/ChallengeAttempt.js'
import { attemptController } from '../controllers/attemptController.js'
import { requireAuth } from '../middleware/requireAuth.js'

export function attemptRoutes({ database, auth = {}, users = User, challenges = Challenge, attempts = ChallengeAttempt }) {
  const router = Router()
  const controller = attemptController(challenges, attempts)
  router.use((_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next() })
  router.use(requireAuth({ auth, database, users }))
  router.get('/', controller.list)
  router.get('/:id', controller.get)
  return router
}
