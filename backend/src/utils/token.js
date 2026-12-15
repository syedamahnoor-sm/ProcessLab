import jwt from 'jsonwebtoken'

const claims = { issuer: 'processlab-api', audience: 'processlab-web' }
export const cookieName = 'processlab_session'

export function signToken(id, auth) {
  return jwt.sign({}, auth.secret, {
    ...claims, algorithm: 'HS256', subject: String(id), expiresIn: auth.seconds,
  })
}

export function verifyToken(token, auth) {
  const payload = jwt.verify(token, auth.secret, {
    ...claims, algorithms: ['HS256'], maxAge: auth.seconds,
  })
  if (!Number.isInteger(payload.exp) || typeof payload.sub !== 'string' ||
      !/^[a-f0-9]{24}$/i.test(payload.sub)) throw new Error('Invalid session.')
  return payload.sub
}

export function cookieOptions(auth) {
  return { httpOnly: true, sameSite: 'lax', secure: auth.secure, path: '/' }
}
