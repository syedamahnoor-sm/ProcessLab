import mongoose from 'mongoose'
import { options, points, reference } from './fields.js'
import { validSubmission } from '../utils/answerValidation.js'

const summary = new mongoose.Schema({
  id: { type: String, required: true, maxlength: 80 },
  title: { type: String, required: true, maxlength: 120 },
  module: { type: String, required: true, maxlength: 32 },
  algorithm: { type: String, required: true, maxlength: 32 },
  difficulty: { type: String, required: true, enum: ['easy', 'medium', 'hard'] },
}, { _id: false, strict: 'throw' })

const feedback = new mongoose.Schema({
  correctAnswer: { type: mongoose.Schema.Types.Mixed, required: true },
  explanation: { type: String, required: true, maxlength: 3000 },
  steps: { type: [String], required: true, validate(value) {
    return Array.isArray(value) && value.length <= 100 && value.every(step => typeof step === 'string' && step.length <= 300)
  } },
}, { _id: false, strict: 'throw' })

const schema = new mongoose.Schema({
  userId: reference('User'),
  challengeId: reference('Challenge'),
  submissionId: { type: String, cast: false, match: /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i },
  submittedAnswer: { type: mongoose.Schema.Types.Mixed, required: true, validate: validSubmission },
  isCorrect: { type: Boolean, cast: false, required: true },
  score: { ...points(0), validate(value) { return Number.isInteger(value) && value === (this.isCorrect ? this.maxScore : 0) } },
  maxScore: points(1),
  challengeSnapshot: { type: summary },
  feedbackSnapshot: { type: feedback },
  revision: { type: String, cast: false, match: /^[a-f0-9]{64}$/ },
}, { ...options(), timestamps: { createdAt: true, updatedAt: false } })

schema.index({ userId: 1, createdAt: -1 })
schema.index({ userId: 1, challengeId: 1 })
schema.index({ userId: 1, submissionId: 1 }, { unique: true, partialFilterExpression: { submissionId: { $type: 'string' } } })
export default mongoose.model('ChallengeAttempt', schema, 'challengeattempts')
