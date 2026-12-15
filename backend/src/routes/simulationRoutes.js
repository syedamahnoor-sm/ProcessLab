import { Router } from 'express'
import User from '../models/User.js'
import SavedSimulation from '../models/SavedSimulation.js'
import { simulationController } from '../controllers/simulationController.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { trustedOrigin } from './authRoutes.js'

export function simulationRoutes({ origins, database, auth, users = User, records = SavedSimulation }) {
  const router = Router()
  const controller = simulationController(records)
  const origin = trustedOrigin(origins)
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'private, no-store')
    next()
  })
  router.use(requireAuth({ auth, users, database }))
  router.param('id', (_req, res, next, id) => {
    if (!/^[a-f0-9]{24}$/i.test(id)) return res.status(400).json({ error: 'Invalid simulation ID.' })
    next()
  })
  router.get('/', controller.list)
  router.post('/', origin, controller.create)
  router.get('/:id', controller.get)
  router.patch('/:id', origin, controller.update)
  router.delete('/:id', origin, controller.remove)
  return router
}
