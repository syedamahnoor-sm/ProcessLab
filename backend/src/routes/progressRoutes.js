import { Router } from 'express'
import { requireAuth } from '../middleware/requireAuth.js'
import User from '../models/User.js'
import { progressController } from '../controllers/progressController.js'

export function progressRoutes({ database, auth, users = User, challenges, attempts, records }) {
  const router = Router()
  router.use((_req, res, next) => { res.set('Cache-Control', 'private, no-store'); next() })
  router.use(requireAuth({ auth, database, users }))
  router.get('/dashboard', progressController({ challenges, attempts, records }))
  return router
}
