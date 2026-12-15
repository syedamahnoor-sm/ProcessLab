import mongoose from 'mongoose'
import { options, text } from './fields.js'

const schema = new mongoose.Schema({
  name: { ...text(80), minlength: 2 },
  email: { ...text(254), lowercase: true, match: /^[^@\s]+@[^@\s]+\.[^@\s]+$/, unique: true },
  passwordHash: {
    ...text(512), minlength: 40, select: false,
    match: /^\$(2[aby]|argon2id)\$\S+$/,
  },
}, options('passwordHash'))

export default mongoose.model('User', schema, 'users')
