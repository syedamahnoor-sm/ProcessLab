const idPattern = /^[A-Za-z0-9_-]{1,64}$/

export function validateChallengeAnswer(challenge, draft) {
  if (!challenge) return { valid: false, error: 'Challenge details are unavailable.' }
  switch (challenge.answerType) {
    case 'number': {
      if (typeof draft !== 'string' || draft.trim() === '') return { valid: false, error: 'Enter a number.' }
      if (!/^-?(?:\d+|\d*\.\d+)$/.test(draft.trim())) return { valid: false, error: 'Enter a standard decimal number.' }
      const value = Number(draft)
      if (!Number.isFinite(value)) return { valid: false, error: 'Enter a finite number.' }
      if (challenge.numericPrecision === 0 && !Number.isInteger(value)) return { valid: false, error: 'Enter a whole number.' }
      if (challenge.numericPrecision != null && challenge.numericPrecision > 0 &&
          draft.trim().split('.')[1]?.length > challenge.numericPrecision) return { valid: false, error: `Use no more than ${challenge.numericPrecision} decimal places.` }
      return { valid: true, answer: { type: 'number', value } }
    }
    case 'option':
      return challenge.options?.some(option => option.id === draft)
        ? { valid: true, answer: { type: 'option', value: draft } }
        : { valid: false, error: 'Choose one of the listed options.' }
    case 'safety':
      return ['safe', 'unsafe'].includes(draft)
        ? { valid: true, answer: { type: 'safety', value: draft } }
        : { valid: false, error: 'Choose Safe or Unsafe.' }
    case 'sequence': {
      if (!Array.isArray(draft) || !draft.length) return { valid: false, error: 'Add at least one identifier to the sequence.' }
      const limit = challenge.sequenceLength ?? 100
      if (draft.length !== limit) return { valid: false, error: `Enter exactly ${limit} identifiers.` }
      const allowed = challenge.configuration?.processes?.map(row => row.id) ??
        (challenge.module === 'deadlock-avoidance' ? Array.from({ length: challenge.configuration.processCount }, (_, i) => 'P' + i) :
          challenge.module === 'disk-scheduling' ? challenge.configuration.queue.map((_, i) => 'R' + (i + 1)) :
            challenge.module === 'page-replacement' ? challenge.configuration.references : [])
      if (!draft.every(item => allowed.includes(item) ||
          (challenge.module === 'page-replacement' && allowed.includes(Number(item))))) return { valid: false, error: 'The sequence contains an identifier outside this challenge.' }
      if (!challenge.allowRepeated && new Set(draft).size !== draft.length) return { valid: false, error: 'Repeated identifiers are not allowed.' }
      return { valid: true, answer: { type: 'sequence', value: draft.slice() } }
    }
    default: return { valid: false, error: 'This answer format is not supported.' }
  }
}

export function challengeSequenceChoices(challenge) {
  if (challenge?.module === 'deadlock-avoidance') return Array.from({ length: challenge.configuration.processCount }, (_, i) => 'P' + i)
  if (challenge?.module === 'disk-scheduling') return challenge.configuration.queue.map((_, i) => 'R' + (i + 1))
  if (challenge?.module === 'cpu-scheduling' || challenge?.module === 'memory-allocation') return challenge.configuration.processes.map(row => row.id)
  if (challenge?.module === 'page-replacement') return [...new Set(challenge.configuration.references)]
  return []
}

export const validChallengeIdentifier = value => typeof value === 'string' && idPattern.test(value)
