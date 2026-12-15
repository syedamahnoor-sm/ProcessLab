import { verifyToken, cookieName } from '../utils/token.js'
import { publicUser } from '../controllers/authController.js'
import { requireDatabase } from './requireDatabase.js'

export function requireAuth({ auth, database, users }) {
  function session(req, res, next) {
    const token = req.cookies?.[cookieName]
    if (!token) return res.status(401).json({ error: 'Sign in required.' })
    if (!auth.secret) return res.status(503).json({ error: 'Authentication unavailable.' })
    try {
      req.subject = verifyToken(token, auth)
    } catch {
      return res.status(401).json({ error: 'Sign in required.' })
    }
    next()
  }
  async function loadUser(req, res, next) {
    const user = await users.findById(req.subject).select('name email')
    if (!user) return res.status(401).json({ error: 'Sign in required.' })
    req.user = publicUser(user)
    next()
  }
  return [session, requireDatabase(database), loadUser]
}
