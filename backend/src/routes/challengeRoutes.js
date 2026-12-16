import { Router } from 'express'
import Challenge from '../models/Challenge.js'
import { challengeController } from '../controllers/challengeController.js'
import { requireDatabase } from '../middleware/requireDatabase.js'

export function challengeRoutes({ database, records = Challenge }) {
  const router = Router()
  const controller = challengeController(records)
  router.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next() })
  router.use(requireDatabase(database))
  router.param('id', (req, res, next, id) => {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || id.length > 80) return res.status(400).json({ error: 'Invalid challenge identifier.' })
    next()
  })
  router.get('/', controller.list)
  router.get('/:id', controller.get)
  return router
}
