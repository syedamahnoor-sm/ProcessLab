import { algorithms } from '../utils/simulationValidation.js'

const modules = Object.keys(algorithms)
const difficulties = ['easy', 'medium', 'hard']
const sorts = {
  catalog: { module: 1, algorithm: 1, difficultyOrder: 1, challengeId: 1 },
  title: { title: 1, challengeId: 1 },
  points: { points: 1, challengeId: 1 },
}

export function challengeListOptions(query) {
  const allowed = ['search', 'module', 'algorithm', 'difficulty', 'sort', 'page', 'limit']
  if (!query || Object.keys(query).some(key => !allowed.includes(key)) ||
      Object.values(query).some(value => Array.isArray(value) || typeof value !== 'string')) return null
  const { search = '', module = '', algorithm = '', difficulty = '', sort = 'catalog', page = '1', limit = '12' } = query
  if (search.length > 120 || (module && !modules.includes(module)) ||
      (algorithm && !modules.some(key => algorithms[key].includes(algorithm))) ||
      (module && algorithm && !algorithms[module].includes(algorithm)) ||
      (difficulty && !difficulties.includes(difficulty)) || !Object.hasOwn(sorts, sort) ||
      !/^\d+$/.test(page) || !/^\d+$/.test(limit) || Number(page) < 1 || Number(page) > 999999 ||
      Number(limit) < 1 || Number(limit) > 50) return null
  const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const filter = { isActive: true }
  if (module) filter.module = module
  if (algorithm) filter.algorithm = algorithm
  if (difficulty) filter.difficulty = difficulty
  if (search) filter.title = { $regex: escaped, $options: 'i' }
  return { filter, sort: sorts[sort], page: Number(page), limit: Number(limit) }
}
