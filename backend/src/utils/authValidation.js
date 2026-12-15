import { validPassword } from './password.js'

export function validateAuth(body, registering) {
  const fields = registering ? ['name', 'email', 'password'] : ['email', 'password']
  if (!body || Object.getPrototypeOf(body) !== Object.prototype ||
      Object.keys(body).some(key => !fields.includes(key)) ||
      fields.some(key => typeof body[key] !== 'string')) {
    return { error: 'Provide only the required text fields.' }
  }
  const name = body.name?.trim()
  const email = body.email.trim().toLowerCase()
  if (registering && (name.length < 2 || name.length > 80 || /\p{Cc}/u.test(name))) {
    return { error: 'Enter a name with 2 to 80 characters.' }
  }
  if (email.length > 254 || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { error: 'Enter a valid email address.' }
  }
  if (!validPassword(body.password)) {
    return { error: 'Use at least 8 characters and at most 72 UTF-8 bytes.' }
  }
  return { name, email, password: body.password }
}
