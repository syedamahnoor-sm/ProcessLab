import { Schema } from 'mongoose'
import { algorithms, validSimulation } from '../utils/simulationValidation.js'

export const text = maxlength => ({ type: String, cast: false, required: true, trim: true, maxlength })
export const reference = ref => ({ type: Schema.Types.ObjectId, ref, required: true })
export const points = min => ({ type: Number, cast: false, required: true, min, max: 1000, validate: Number.isInteger })

export function options(...privateFields) {
  function transform(_doc, result) {
    for (const key of privateFields) delete result[key]
    return result
  }
  return {
    strict: 'throw', timestamps: true, bufferCommands: false,
    toJSON: { transform }, toObject: { transform },
  }
}

export const simulationFields = {
  title: text(120),
  module: { ...text(32), enum: Object.keys(algorithms) },
  algorithm: { ...text(32), enum: Object.values(algorithms).flat() },
  configuration: {
    type: Schema.Types.Mixed,
    required: true,
    validate(value) { return validSimulation(this.module, this.algorithm, value) },
  },
}
