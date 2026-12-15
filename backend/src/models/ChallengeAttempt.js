import mongoose from 'mongoose'
import { options, points, reference } from './fields.js'
import { validSubmission } from '../utils/answerValidation.js'

const schema = new mongoose.Schema({
  userId: reference('User'),
  challengeId: reference('Challenge'),
  submittedAnswer: { type: mongoose.Schema.Types.Mixed, required: true, validate: validSubmission },
  isCorrect: { type: Boolean, cast: false, required: true },
  score: { ...points(0), validate(value) { return Number.isInteger(value) && value <= this.maxScore } },
  maxScore: points(1),
}, { ...options(), timestamps: { createdAt: true, updatedAt: false } })

schema.index({ userId: 1, createdAt: -1 })
schema.index({ userId: 1, challengeId: 1 })
export default mongoose.model('ChallengeAttempt', schema, 'challengeattempts')
