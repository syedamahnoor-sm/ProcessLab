import { pageErrors } from './pageInputs.js'

function fifo(loadedAt) {
  return loadedAt.indexOf(Math.min(...loadedAt))
}

function lru(lastAccess) {
  return lastAccess.indexOf(Math.min(...lastAccess))
}

function optimal(nextUses) {
  const neverUsedAgain = nextUses.indexOf(-1)
  return neverUsedAgain >= 0 ? neverUsedAgain : nextUses.indexOf(Math.max(...nextUses))
}

export function simulatePages(algorithm, references, frameCount) {
  const error = Object.values(pageErrors(algorithm, references, frameCount)).find(Boolean)
  if (error) throw new Error(error)

  const frames = Array(frameCount).fill(null)
  const loadedAt = Array(frameCount).fill(null)
  const lastAccess = Array(frameCount).fill(null)
  const decisions = []
  const snapshots = []
  let hits = 0
  let faults = 0
  let replacements = 0

  function snapshot(decision) {
    const state = {
      ...decision, step: decisions.length, frames: [...frames], hits, faults, replacements,
    }
    if (algorithm === 'FIFO') state.loadedAt = [...loadedAt]
    if (algorithm === 'LRU') state.lastAccess = [...lastAccess]
    snapshots.push(state)
  }

  snapshot({
    index: null, page: null, hit: null, frameIndex: null, evicted: null, replaced: false,
    explanation: 'All frames are empty before the first reference.',
  })

  for (const [index, page] of references.entries()) {
    const before = [...frames]
    let frameIndex = frames.indexOf(page)
    const hit = frameIndex !== -1
    let evicted = null
    let explanation
    let nextUses

    if (hit) {
      hits++
      explanation = 'Page ' + page + ' is already resident.'
      if (algorithm === 'FIFO') explanation += ' Its load order stays the same.'
      if (algorithm === 'LRU') explanation += ' It becomes the most recently used page.'
    } else {
      faults++
      frameIndex = frames.indexOf(null)
      if (frameIndex !== -1) {
        explanation = 'Load the missing page into the first empty frame.'
      } else {
        replacements++
        if (algorithm === 'FIFO') {
          frameIndex = fifo(loadedAt)
          explanation = 'Evict the earliest loaded page, resident since reference ' + (loadedAt[frameIndex] + 1) + '.'
        } else if (algorithm === 'LRU') {
          frameIndex = lru(lastAccess)
          explanation = 'Evict the least recently used page, last accessed at reference ' + (lastAccess[frameIndex] + 1) + '.'
        } else {
          nextUses = frames.map(resident => references.indexOf(resident, index + 1))
          frameIndex = optimal(nextUses)
          explanation = nextUses[frameIndex] === -1
            ? 'Choose the first frame whose page is never used again.'
            : 'The farthest next use is reference ' + (nextUses[frameIndex] + 1) + '.'
        }
        evicted = frames[frameIndex]
      }
      frames[frameIndex] = page
      loadedAt[frameIndex] = index
    }
    lastAccess[frameIndex] = index
    const decision = {
      index, page, hit, frameIndex, evicted, replaced: evicted !== null,
      before, after: [...frames], explanation,
    }
    if (nextUses) decision.nextUses = nextUses
    decisions.push(decision)
    snapshot(decision)
  }

  return {
    algorithm, references: [...references], frameCount, decisions, snapshots,
    finalFrames: frames, hits, faults, replacements,
  }
}

export function runFIFO(references, frameCount) {
  return simulatePages('FIFO', references, frameCount)
}

export function runLRU(references, frameCount) {
  return simulatePages('LRU', references, frameCount)
}

export function runOptimal(references, frameCount) {
  return simulatePages('Optimal', references, frameCount)
}
