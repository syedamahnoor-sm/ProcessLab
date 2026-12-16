import { challengeListOptions } from '../utils/challengeQuery.js'
import { algorithms } from '../utils/simulationValidation.js'

function publicChallenge(doc, detail = false) {
  const value = key => doc[key]
  const result = {
    id: value('challengeId'), title: value('title'), module: value('module'), algorithm: value('algorithm'),
    difficulty: value('difficulty'), answerType: value('answerType'), points: value('points'),
  }
  if (detail) Object.assign(result, {
    question: value('question'), configuration: value('configuration'),
    options: (value('options') ?? []).map(({ id, label }) => ({ id, label })),
    sequenceLength: value('sequenceLength') ?? null,
    allowRepeated: value('allowRepeated') ?? false, numericPrecision: value('numericPrecision') ?? null,
  })
  return result
}

export function challengeController(records) {
  return {
    async list(req, res) {
      const options = challengeListOptions(req.query)
      if (!options) return res.status(400).json({ error: 'Invalid challenge filters.' })
      const [total, rows, coverage] = await Promise.all([
        records.countDocuments(options.filter),
        records.find(options.filter).sort(options.sort).skip((options.page - 1) * options.limit).limit(options.limit).lean(),
        Promise.all(Object.keys(algorithms).map(async module => ({
          module, count: await records.countDocuments({ isActive: true, module }),
        }))),
      ])
      res.json({ challenges: rows.map(row => publicChallenge(row)),
        pagination: { page: options.page, limit: options.limit, total, totalPages: Math.ceil(total / options.limit) }, coverage })
    },
    async get(req, res) {
      const row = await records.findOne({ challengeId: req.params.id, isActive: true })
      if (!row) return res.status(404).json({ error: 'Challenge not found.' })
      res.json({ challenge: publicChallenge(row, true) })
    },
  }
}
