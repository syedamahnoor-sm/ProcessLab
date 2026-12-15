import { apiUrl } from '../auth/api.js'
import { modules, validId } from './configuration.js'

function failure(status) {
  const errors = {
    400: 'Check the title, filters and simulation inputs.',
    401: 'Your session ended. Sign in again.',
    404: 'This simulation is no longer available.',
    503: 'Saved simulations are temporarily unavailable.',
  }
  return Object.assign(Error(errors[status] ?? 'Unable to confirm the request. Check your connection and retry.'), { status })
}

function metadata(item) {
  return validId(item?.id) && Object.hasOwn(modules, item.module) &&
    typeof item.title === 'string' && item.title.trim() && typeof item.algorithm === 'string' &&
    Number.isInteger(item.schemaVersion) && Number.isFinite(Date.parse(item.updatedAt)) &&
    Number.isFinite(Date.parse(item.createdAt))
}

async function request(method, { id, body, query, signal } = {}) {
  if (id !== undefined && !validId(id)) throw failure(400)
  const url = new URL('/api/simulations' + (id ? '/' + id : ''), apiUrl)
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== '') url.searchParams.set(key, value)
  }
  let response
  try {
    response = await fetch(url, {
      method, credentials: 'include', cache: 'no-store',
      signal: AbortSignal.any([AbortSignal.timeout(15000), ...(signal ? [signal] : [])]),
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: JSON.stringify(body),
    })
  } catch {
    throw failure()
  }
  if (!response.ok) throw failure(response.status)
  const result = await response.json().catch(() => null)
  if (method === 'DELETE') {
    if (result?.deleted !== true) throw failure()
    return
  }
  if (query) {
    const p = result?.pagination
    if (!Array.isArray(result?.simulations) || !result.simulations.every(row => metadata(row) && typeof row.summary === 'string') ||
        !p || ![p.page, p.limit, p.total, p.totalPages].every(Number.isSafeInteger) ||
        p.page < 1 || p.limit < 1 || p.limit > 50 || p.total < 0 || result.simulations.length > p.limit ||
        p.totalPages !== Math.ceil(p.total / p.limit)) throw failure()
    return result
  }
  const item = result?.simulation
  if (!metadata(item) || !item.configuration || (id && item.id !== id.toLowerCase())) throw failure()
  return item
}

export const createSimulation = body => request('POST', { body })
export const listSimulations = (query = {}, signal) => request('GET', { query, signal })
export const getSimulation = (id, signal) => request('GET', { id, signal })
export const updateSimulation = (id, body) => request('PATCH', { id, body })
export const deleteSimulation = id => request('DELETE', { id })
