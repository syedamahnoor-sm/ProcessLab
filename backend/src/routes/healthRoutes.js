import { Router } from 'express'
import { liveness, readiness } from '../controllers/healthController.js'
import { requireDatabase } from '../middleware/requireDatabase.js'

export function healthRoutes(database) {
  const router = Router()
  router.get('/', liveness)
  router.get('/ready', requireDatabase(database), readiness)
  return router
}
