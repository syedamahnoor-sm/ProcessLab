export const answerTypes = ['number', 'option', 'safety', 'sequence']
const identifier = value => typeof value === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(value)

export function validAnswer(type, value) {
  switch (type) {
    case 'number': return Number.isFinite(value) && Math.abs(value) <= 1_000_000_000
    case 'option': return identifier(value)
    case 'safety': return value === 'safe' || value === 'unsafe'
    case 'sequence':
      return Array.isArray(value) && value.length >= 1 && value.length <= 100 &&
        Array.from(value).every(item => identifier(item) ||
          (Number.isInteger(item) && item >= 0 && item <= 1_000_000))
    default: return false
  }
}

export function validSubmission(answer) {
  return answer != null && Object.getPrototypeOf(answer) === Object.prototype &&
    Object.keys(answer).length === 2 && Object.hasOwn(answer, 'type') &&
    Object.hasOwn(answer, 'value') && validAnswer(answer.type, answer.value)
}
