import mongoose from 'mongoose'
import { options, reference, simulationFields } from './fields.js'

const schema = new mongoose.Schema({
  userId: reference('User'),
  ...simulationFields,
  schemaVersion: { type: Number, cast: false, default: 1, enum: [1], required: true },
}, options())

schema.index({ userId: 1, updatedAt: -1 })
export default mongoose.model('SavedSimulation', schema, 'savedsimulations')
