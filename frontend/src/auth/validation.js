import { simulatorModules } from '../modules.js'

export function destination(path) {
  if (typeof path !== 'string') return '/dashboard'
  for (const item of simulatorModules) {
    const prefix = item.path + '?saved='
    if (path === item.path || (path.startsWith(prefix) && /^[a-f0-9]{24}$/i.test(path.slice(prefix.length)))) return path
  }
  if (path === '/saved-simulations' || path === '/challenges/history' || path === '/challenges') return path
  if (/^\/challenges\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path) && path.length <= 92) return path
  return '/dashboard'
}

export function validateForm(fields, register) {
  const errors = {}
  const name = fields.name?.trim()
  const email = fields.email.trim().toLowerCase()
  if (register && (!name || name.length < 2 || name.length > 80 || /\p{Cc}/u.test(name))) {
    errors.name = 'Enter your full name using 2 to 80 characters.'
  }
  if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    errors.email = 'Enter a valid email address.'
  }
  if (Array.from(fields.password).length < 8) errors.password = 'Enter at least 8 characters.'
  else if (new TextEncoder().encode(fields.password).length > 72) errors.password = 'Your password exceeds 72 UTF-8 bytes.'
  if (register && (!fields.confirmPassword || fields.confirmPassword !== fields.password)) {
    errors.confirmPassword = 'Enter the same password again.'
  }
  return errors
}
