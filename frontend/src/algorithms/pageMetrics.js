import { simulatePages } from './pageReplacement.js'

export function pageMetrics(result, state = result) {
  const { hits, faults, replacements } = state
  const total = result.references.length
  const processed = hits + faults
  return {
    total, processed, pending: total - processed,
    unique: new Set(result.references).size,
    frameCount: result.frameCount,
    hits, faults, replacements, loads: faults - replacements,
    hitRatio: processed ? hits / processed * 100 : null,
    faultRatio: processed ? faults / processed * 100 : null,
  }
}

export function comparePages(names, references, frameCount) {
  if (!Array.isArray(names) || names.length < 2 || names.length > 3 || new Set(names).size !== names.length) {
    throw new Error('Select two or three different algorithms.')
  }
  return Array.from(names, id => ({ id, ...pageMetrics(simulatePages(id, references, frameCount)) }))
}

export function pageLeaders(rows, key) {
  const higher = key === 'hits' || key === 'hitRatio'
  const best = (higher ? Math.max : Math.min)(...rows.map(row => row[key]))
  return rows.filter(row => row[key] === best).map(row => row.id)
}
