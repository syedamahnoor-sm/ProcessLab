import bcrypt from 'bcrypt'
import { randomBytes } from 'node:crypto'

export function validPassword(password) {
  return typeof password === 'string' && password.isWellFormed() &&
    Buffer.byteLength(password) <= 72 && Array.from(password).length >= 8
}

export async function hashPassword(password) {
  if (!validPassword(password)) throw new TypeError('Invalid password length.')
  return bcrypt.hash(password, 12)
}

// Pay the same comparison cost when the email is unknown.
let dummy
export async function matchesPassword(password, hash) {
  if (!validPassword(password)) return false
  if (!hash) dummy ??= hashPassword(randomBytes(32).toString('hex'))
  const matches = await bcrypt.compare(password, hash || await dummy)
  return Boolean(hash) && matches
}
