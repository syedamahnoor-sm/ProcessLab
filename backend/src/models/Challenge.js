import mongoose from 'mongoose'
import { options, points, simulationFields, text } from './fields.js'
import { answerTypes, validAnswer } from '../utils/answerValidation.js'

const schema = new mongoose.Schema({
  ...simulationFields,
  difficulty: { ...text(10), enum: ['easy', 'medium', 'hard'] },
  question: text(2000),
  answerType: { ...text(10), enum: answerTypes },
  expectedAnswer: {
    type: mongoose.Schema.Types.Mixed, required: true, select: false,
    validate(value) { return validAnswer(this.answerType, value) },
  },
  explanation: { ...text(3000), select: false },
  points: points(1),
  isActive: { type: Boolean, cast: false, required: true, default: true },
}, options('expectedAnswer', 'explanation'))

export default mongoose.model('Challenge', schema, 'challenges')
