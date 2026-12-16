import mongoose from 'mongoose'
import { options, points, simulationFields, text } from './fields.js'
import { answerTypes, validAnswer } from '../utils/answerValidation.js'

const optionSchema = new mongoose.Schema({
  id: { type: String, cast: false, required: true, match: /^[A-Za-z0-9_-]{1,32}$/ },
  label: { type: String, cast: false, required: true, trim: true, maxlength: 160 },
}, { _id: false, strict: 'throw' })

function expectedSequenceMatches(challenge, value) {
  if (!Array.isArray(value) || value.length !== challenge.sequenceLength) return false
  const config = challenge.configuration
  const allowed = challenge.module === 'cpu-scheduling' || challenge.module === 'memory-allocation'
    ? config.processes.map(row => row.id)
    : challenge.module === 'deadlock-avoidance'
      ? Array.from({ length: config.processCount }, (_, i) => 'P' + i)
      : challenge.module === 'disk-scheduling'
        ? config.queue.map((_, i) => 'R' + (i + 1))
        : config.references
  return value.every(item => allowed.includes(item) || (challenge.module === 'page-replacement' && allowed.includes(Number(item)))) &&
    (challenge.allowRepeated || new Set(value.map(String)).size === value.length)
}

const schema = new mongoose.Schema({
  challengeId: { type: String, cast: false, required: true, trim: true, maxlength: 80, match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/ },
  ...simulationFields,
  difficulty: { ...text(10), enum: ['easy', 'medium', 'hard'] },
  difficultyOrder: { type: Number, cast: false, select: false, default() { return ['easy', 'medium', 'hard'].indexOf(this.difficulty) }, min: 0, max: 2, validate: Number.isInteger },
  question: text(2000),
  answerType: { ...text(10), enum: answerTypes },
  objective: { type: String, cast: false, required: true, select: false, enum: ['metric', 'choice', 'sequence', 'safety'],
    validate(value) { return ({ number: 'metric', option: 'choice', sequence: 'sequence', safety: 'safety' })[this.answerType] === value } },
  options: { type: [optionSchema], default: [], validate(value) {
    return Array.isArray(value) && value.length <= 8 && value.every(option =>
      option && /^[A-Za-z0-9_-]{1,32}$/.test(option.id) && typeof option.label === 'string' &&
      option.label.trim() === option.label && option.label.length > 0 && option.label.length <= 160) &&
      new Set(value.map(option => option.id)).size === value.length &&
      (this.answerType === 'option' ? value.length >= 2 && value.some(option => option.id === this.expectedAnswer) : value.length === 0)
  } },
  sequenceMode: { type: String, cast: false, select: false, required() { return this.answerType === 'sequence' }, enum: ['exact', 'valid-safe-sequence'] },
  sequenceLength: { type: Number, cast: false, required() { return this.answerType === 'sequence' }, min: 1, max: 100, validate: Number.isInteger },
  allowRepeated: { type: Boolean, cast: false, default: false, validate(value) { return this.answerType === 'sequence' || value === false } },
  numericPrecision: { type: Number, cast: false, required() { return this.answerType === 'number' }, min: 0, max: 4, validate: Number.isInteger },
  expectedAnswer: {
    type: mongoose.Schema.Types.Mixed, required: true, select: false,
    validate(value) {
      return validAnswer(this.answerType, value) &&
        (this.answerType !== 'sequence' || expectedSequenceMatches(this, value))
    },
  },
  explanation: { ...text(3000), select: false },
  points: points(1),
  isActive: { type: Boolean, cast: false, required: true, default: true },
}, options('expectedAnswer', 'explanation', 'objective', 'sequenceMode', 'difficultyOrder'))

schema.index({ challengeId: 1 }, { unique: true })
schema.index({ isActive: 1, module: 1, algorithm: 1, difficultyOrder: 1, challengeId: 1 })

export default mongoose.model('Challenge', schema, 'challenges')
