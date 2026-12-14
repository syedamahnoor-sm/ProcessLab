import { pageReplacement } from '../modules.js'

function referenceError(references) {
  if (!Array.isArray(references) || !references.length) return 'Enter at least one page reference.'
  if (references.length > 100) return 'Use at most 100 references.'
  for (const page of references) {
    if (!Number.isInteger(page) || page < 0 || page > 9999) {
      return 'Use whole page numbers from 0 to 9999.'
    }
  }
  return ''
}

export function pageErrors(algorithm, references, frameCount) {
  return {
    algorithm: pageReplacement.algorithms.includes(algorithm) ? '' : 'Choose FIFO, LRU or Optimal.',
    references: referenceError(references),
    frames: Number.isInteger(frameCount) && frameCount >= 1 && frameCount <= 10
      ? '' : 'Enter a whole number of frames from 1 to 10.',
  }
}

export function parsePageInputs(algorithm, text, frames) {
  const input = text.trim()
  const frameCount = /^\d+$/.test(frames.trim()) ? Number(frames) : null
  const validFormat = /^\d+(?:(?:\s*,\s*|\s+)\d+)*$/.test(input)
  const references = validFormat ? input.split(/[,\s]+/).map(Number) : []
  const errors = pageErrors(algorithm, references, frameCount)
  if (input && !validFormat) {
    errors.references = 'Separate whole page numbers with spaces or commas. Include a number on both sides of each comma.'
  }
  return { references, frameCount, errors }
}
