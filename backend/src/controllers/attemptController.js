import mongoose from 'mongoose'
import { evaluateChallenge, challengeRevision, normalizeChallengeAnswer } from '../utils/challengeEvaluation.js'

const slug = value => typeof value === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 80
const objectId = value => typeof value === 'string' && /^[a-f0-9]{24}$/i.test(value)
const submissionId = value => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value)
const invalid = res => res.status(400).json({ error: 'Invalid attempt input or filters.' })
const missing = res => res.status(404).json({ error: 'Challenge or attempt not found.' })
const conflict = res => res.status(409).json({ error: 'Submission ID is already used for a different answer.' })

function pagination(query) {
  const page = query.page ?? '1'; const limit = query.limit ?? '12'
  if (typeof page !== 'string' || typeof limit !== 'string' || !/^\d+$/.test(page) || !/^\d+$/.test(limit) ||
      Number(page) < 1 || Number(page) > 999999 || Number(limit) < 1 || Number(limit) > 50) return null
  return { page: Number(page), limit: Number(limit) }
}

function present(doc, detail = false, active) {
  const item = {
    id: String(doc._id), challengeId: doc.challengeSnapshot?.id ?? null,
    title: doc.challengeSnapshot?.title ?? 'Unavailable challenge',
    module: doc.challengeSnapshot?.module ?? null, algorithm: doc.challengeSnapshot?.algorithm ?? null,
    difficulty: doc.challengeSnapshot?.difficulty ?? null,
    submittedAnswer: doc.submittedAnswer, isCorrect: doc.isCorrect, score: doc.score,
    maxScore: doc.maxScore, createdAt: doc.createdAt,
  }
  if (detail) item.feedback = doc.feedbackSnapshot ?? null
  if (typeof active === 'boolean') item.active = active
  return item
}

function sameSubmission(doc, challenge, submittedAnswer) {
  return String(doc.challengeId) === String(challenge._id) &&
    JSON.stringify(doc.submittedAnswer) === JSON.stringify(submittedAnswer)
}

async function progress(attempts, userId, challengeId) {
  const match = { userId, challengeId }
  const [attemptCount, correctCount, best] = await Promise.all([
    attempts.countDocuments(match),
    attempts.countDocuments({ ...match, isCorrect: true }),
    attempts.findOne(match).sort({ score: -1, createdAt: -1, _id: -1 }).select('score').lean(),
  ])
  return { attemptCount, correctCount, bestScore: best?.score ?? 0, solved: correctCount > 0 }
}

export function attemptController(challenges, attempts) {
  async function submit(req, res) {
    const body = req.body
    if (!body || Array.isArray(body) || Object.keys(body).sort().join(',') !== 'answer,submissionId' ||
        !submissionId(body.submissionId)) return invalid(res)
    const challenge = await challenges.findOne({ challengeId: req.params.id, isActive: true })
      .select('+expectedAnswer +explanation +sequenceMode +objective')
    if (!challenge) return missing(res)
    const submittedAnswer = normalizeChallengeAnswer(challenge, body.answer)
    if (!submittedAnswer) return invalid(res)
    const key = { userId: req.user.id, submissionId: body.submissionId }
    let doc = await attempts.findOne(key)
    if (doc) {
      if (!sameSubmission(doc, challenge, submittedAnswer)) return conflict(res)
      return res.status(200).json({ attempt: present(doc), feedback: doc.feedbackSnapshot,
        progress: await progress(attempts, req.user.id, challenge._id), replayed: true })
    }
    const result = evaluateChallenge(challenge, submittedAnswer)
    if (!result) return invalid(res)
    const snapshot = { id: challenge.challengeId, title: challenge.title, module: challenge.module,
      algorithm: challenge.algorithm, difficulty: challenge.difficulty }
    try {
      doc = await attempts.create({ userId: req.user.id, challengeId: challenge._id,
        submissionId: body.submissionId, submittedAnswer: result.submittedAnswer,
        isCorrect: result.isCorrect, score: result.score, maxScore: result.maxScore,
        challengeSnapshot: snapshot, feedbackSnapshot: result.feedback,
        revision: challengeRevision(challenge) })
    } catch (error) {
      if (error.code !== 11000) throw error
      doc = await attempts.findOne(key)
      if (!doc || !sameSubmission(doc, challenge, submittedAnswer)) return conflict(res)
      return res.status(200).json({ attempt: present(doc), feedback: doc.feedbackSnapshot,
        progress: await progress(attempts, req.user.id, challenge._id), replayed: true })
    }
    res.status(201).json({ attempt: present(doc), feedback: result.feedback,
      progress: await progress(attempts, req.user.id, challenge._id), replayed: false })
  }

  async function byChallenge(req, res) {
    if (Object.keys(req.query).some(key => !['page', 'limit'].includes(key))) return invalid(res)
    const paging = pagination(req.query)
    if (!paging) return invalid(res)
    const challenge = await challenges.findOne({ challengeId: req.params.id })
    if (!challenge) return missing(res)
    const filter = { userId: req.user.id, challengeId: challenge._id }
    const [total, rows, summary] = await Promise.all([
      attempts.countDocuments(filter),
      attempts.find(filter).sort({ createdAt: -1, _id: -1 }).skip((paging.page - 1) * paging.limit).limit(paging.limit).lean(),
      progress(attempts, req.user.id, challenge._id),
    ])
    res.json({ attempts: rows.map(row => present(row)), progress: summary,
      pagination: { ...paging, total, totalPages: Math.ceil(total / paging.limit) } })
  }

  async function list(req, res) {
    if (Object.keys(req.query).some(key => !['module', 'challengeId', 'correct', 'page', 'limit'].includes(key))) return invalid(res)
    const paging = pagination(req.query)
    const { module, challengeId, correct } = req.query
    const modules = ['cpu-scheduling', 'memory-allocation', 'page-replacement', 'deadlock-avoidance', 'disk-scheduling']
    if (!paging || (module !== undefined && (typeof module !== 'string' || !modules.includes(module))) ||
        (challengeId !== undefined && !slug(challengeId)) ||
        (correct !== undefined && !['true', 'false'].includes(correct))) return invalid(res)
    const filter = { userId: req.user.id }
    if (module) filter['challengeSnapshot.module'] = module
    if (challengeId) filter['challengeSnapshot.id'] = challengeId
    if (correct !== undefined) filter.isCorrect = correct === 'true'
    const [total, rows] = await Promise.all([
      attempts.countDocuments(filter),
      attempts.find(filter).sort({ createdAt: -1, _id: -1 }).skip((paging.page - 1) * paging.limit).limit(paging.limit).lean(),
    ])
    const active = await challenges.find({ challengeId: { $in: [...new Set(rows.map(row => row.challengeSnapshot?.id).filter(Boolean))] }, isActive: true }).select('challengeId').lean()
    const activeIds = new Set(active.map(row => row.challengeId))
    res.json({ attempts: rows.map(row => present(row, false, activeIds.has(row.challengeSnapshot?.id))),
      pagination: { ...paging, total, totalPages: Math.ceil(total / paging.limit) } })
  }

  async function get(req, res) {
    if (!objectId(req.params.id)) return invalid(res)
    const doc = await attempts.findOne({ _id: req.params.id, userId: req.user.id })
    if (!doc) return missing(res)
    res.json({ attempt: present(doc, true) })
  }

  async function catalogProgress(req, res) {
    if (Object.keys(req.query).join(',') !== 'ids' || typeof req.query.ids !== 'string') return invalid(res)
    const ids = req.query.ids.split(',')
    if (ids.length < 1 || ids.length > 50 || new Set(ids).size !== ids.length || ids.some(id => !slug(id))) return invalid(res)
    const rows = await challenges.find({ challengeId: { $in: ids }, isActive: true }).select('challengeId').lean()
    if (!rows.length) return res.json({ progress: {} })
    const userId = new mongoose.Types.ObjectId(req.user.id)
    const groups = await attempts.aggregate([
      { $match: { userId, challengeId: { $in: rows.map(row => row._id) } } },
      { $group: { _id: '$challengeId', attemptCount: { $sum: 1 }, correctCount: { $sum: { $cond: ['$isCorrect', 1, 0] } }, bestScore: { $max: '$score' } } },
    ])
    const byId = new Map(groups.map(group => [String(group._id), group]))
    res.json({ progress: Object.fromEntries(rows.map(row => {
      const found = byId.get(String(row._id))
      return [row.challengeId, { attemptCount: found?.attemptCount ?? 0,
        correctCount: found?.correctCount ?? 0, bestScore: found?.bestScore ?? 0,
        solved: (found?.correctCount ?? 0) > 0 }]
    })) })
  }

  return { submit, byChallenge, list, get, catalogProgress }
}
