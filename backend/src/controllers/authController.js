import { validateAuth } from '../utils/authValidation.js'
import { hashPassword, matchesPassword } from '../utils/password.js'
import { signToken, cookieOptions, cookieName } from '../utils/token.js'

export function publicUser(user) {
  return { id: String(user._id), name: user.name, email: user.email }
}

export function authController(users, auth) {
  function establish(res, user, created) {
    res.cookie(cookieName, signToken(user._id, auth), {
      ...cookieOptions(auth), maxAge: auth.seconds * 1000,
    })
    res.status(created ? 201 : 200).json({
      message: created ? 'Account created successfully.' : 'Signed in successfully.',
      user: publicUser(user),
    })
  }

  async function register(req, res) {
    const { error, name, email, password } = validateAuth(req.body, true)
    if (error) return res.status(400).json({ error })
    // The unique email index also covers concurrent signups.
    const passwordHash = await hashPassword(password)
    let user
    try {
      user = await users.create({ name, email, passwordHash })
    } catch (error) {
      if (error.code === 11000) return res.status(409).json({ error: 'Unable to create this account. Try signing in.' })
      throw error
    }
    establish(res, user, true)
  }

  async function login(req, res) {
    const { error, email, password } = validateAuth(req.body, false)
    if (error) return res.status(400).json({ error })
    const user = await users.findOne({ email }).select('+passwordHash')
    if (!await matchesPassword(password, user?.passwordHash)) {
      return res.status(401).json({ error: 'Incorrect email or password.' })
    }
    establish(res, user, false)
  }

  function logout(_req, res) {
    res.clearCookie(cookieName, cookieOptions(auth))
    res.json({ message: 'Signed out.' })
  }
  return { register, login, logout }
}
