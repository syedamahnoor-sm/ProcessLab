import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import User from '../models/User.js'
import { requireDatabase } from '../middleware/requireDatabase.js'
import { requireAuth } from '../middleware/requireAuth.js'
import { authController } from '../controllers/authController.js'

export function trustedOrigin(origins) {
  return (req, res, next) => {
    if (!origins.includes(req.get('Origin'))) return res.status(403).json({ error: 'Untrusted origin.' })
    next()
  }
}

function limit(skipSuccessfulRequests) {
  return rateLimit({
    windowMs: 15 * 60 * 1000, limit: 10, skipSuccessfulRequests,
    standardHeaders: true, legacyHeaders: false,
    message: { error: 'Too many attempts. Try again in 15 minutes.' },
  })
}

export function authRoutes({ origins, auth, database, users = User }) {
  const router = Router()
  const controller = authController(users, auth)
  const origin = trustedOrigin(origins)
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  router.post('/logout', origin, controller.logout)
  router.get('/me', requireAuth({ database, auth, users }), (req, res) => res.json({ user: req.user }))

  function configured(_req, res, next) {
    if (!auth.secret) return res.status(503).json({ error: 'Authentication unavailable.' })
    next()
  }
  router.post('/register', origin, configured, limit(false), requireDatabase(database), controller.register)
  router.post('/login', origin, configured, limit(true), requireDatabase(database), controller.login)
  return router
}
