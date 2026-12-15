import { algorithms, validSimulation } from './simulationValidation.js'

const sorts = {
  updated: { updatedAt: -1 }, newest: { createdAt: -1 }, oldest: { createdAt: 1 },
  az: { title: 1 }, za: { title: -1 },
}

export function simulationInput(body, existing) {
  const allowed = ['title', 'algorithm', 'configuration']
  if (!existing) allowed.push('module')
  if (!body || Object.getPrototypeOf(body) !== Object.prototype || !Object.keys(body).length ||
      Object.keys(body).some(key => !allowed.includes(key))) return null
  const value = key => Object.hasOwn(body, key) ? body[key] : existing?.[key]
  const title = value('title')
  const module = value('module')
  const algorithm = value('algorithm')
  const configuration = value('configuration')
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 120 ||
      !validSimulation(module, algorithm, configuration)) return null
  return { title: title.trim(), module, algorithm, configuration }
}

export function listOptions(query) {
  const allowed = ['search', 'module', 'algorithm', 'sort', 'page', 'limit']
  if (Object.entries(query).some(([key, value]) => !allowed.includes(key) || typeof value !== 'string')) return null
  const { search = '', module, algorithm, sort = 'updated', page = '1', limit = '12' } = query
  if (!/^[1-9]\d{0,5}$/.test(page) || !/^[1-9]\d?$/.test(limit) || Number(limit) > 50 ||
      search.length > 120 || search.includes('\0') || !Object.hasOwn(sorts, sort)) return null
  const filter = {}
  if (module !== undefined) {
    if (!Object.hasOwn(algorithms, module)) return null
    filter.module = module
  }
  if (algorithm !== undefined) {
    const choices = module ? algorithms[module] : Object.values(algorithms).flat()
    if (!choices.includes(algorithm)) return null
    filter.algorithm = algorithm
  }
  if (search.trim()) filter.title = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i')
  return { filter, sort: { ...sorts[sort], _id: 1 }, page: Number(page), limit: Number(limit) }
}
