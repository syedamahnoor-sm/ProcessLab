import mongoose from 'mongoose'
import { readEnv } from '../src/config/env.js'
import { createDatabase } from '../src/config/database.js'
import Challenge from '../src/models/Challenge.js'
import { challengeBank } from '../src/data/challengeBank.js'

function normalized(value) {
  if (Array.isArray(value)) return value.map(normalized)
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(key => [key, normalized(value[key])]))
  return value
}

export async function validateChallengeBank(bank = challengeBank) {
  if (bank.length !== 51 || new Set(bank.map(row => row.challengeId)).size !== bank.length) {
    throw new Error('Challenge bank must contain 51 unique challenge identifiers.')
  }
  for (const data of bank) {
    try { await new Challenge(data).validate() }
    catch (error) { throw new Error(`${data.challengeId}: ${error.message}`) }
  }
  return { total: bank.length, valid: true }
}

export async function seedChallenges({ model = Challenge, bank = challengeBank } = {}) {
  await validateChallengeBank(bank)
  const counts = { inserted: 0, updated: 0, unchanged: 0 }
  for (const data of bank) {
    const existing = await model.findOne({ challengeId: data.challengeId }).select('+expectedAnswer +explanation +objective +sequenceMode +difficultyOrder')
    if (!existing) {
      await model.create(data)
      counts.inserted++
      continue
    }
    const stored = existing.toObject({ transform: false })
    const before = Object.fromEntries(Object.keys(data).map(key => [key, stored[key]]))
    if (JSON.stringify(normalized(before)) === JSON.stringify(normalized(data))) {
      counts.unchanged++
    } else {
      Object.assign(existing, data)
      await existing.save()
      counts.updated++
    }
  }
  return counts
}

async function main() {
  const command = process.argv[2]
  const summary = await validateChallengeBank()
  if (command === '--validate') {
    console.log(`Validated ${summary.total} challenge records without database access.`)
    return
  }
  if (command !== '--seed') throw new Error('Choose --validate or explicitly pass --seed.')
  const config = readEnv()
  if (!config.uri) throw new Error('MONGODB_URI is required to seed challenge content.')
  const database = createDatabase(config.uri, mongoose)
  if (!await database.connect()) throw new Error('Database unavailable; challenge bank was not seeded.')
  try {
    await Challenge.createIndexes()
    const counts = await seedChallenges()
    console.log(`Challenge seed complete: ${counts.inserted} inserted, ${counts.updated} updated, ${counts.unchanged} unchanged.`)
  } finally {
    await database.disconnect()
  }
}

if (import.meta.main) main().catch(error => {
  console.error(error.message)
  process.exitCode = 1
})
