import mongoose from 'mongoose'
import Challenge from '../models/Challenge.js'
import ChallengeAttempt from '../models/ChallengeAttempt.js'
import SavedSimulation from '../models/SavedSimulation.js'
import { calculateProgress, recentLearning } from '../services/studentProgress.js'

export function progressController({ challenges = Challenge, attempts = ChallengeAttempt, records = SavedSimulation } = {}) {
  return async function dashboard(req, res) {
    if (Object.keys(req.query).length) return res.status(400).json({ error: 'Unsupported dashboard filters.' })
    const userId = new mongoose.Types.ObjectId(req.user.id)
    const [catalog, best, lifetime, recentAttempts, recentSaved] = await Promise.all([
      challenges.find({ isActive: true }).select('_id challengeId title module difficulty points').lean(),
      attempts.aggregate([{ $match: { userId } }, { $group: { _id: '$challengeId',
        correctCount: { $sum: { $cond: ['$isCorrect', 1, 0] } }, bestScore: { $max: '$score' } } }]),
      attempts.aggregate([{ $match: { userId } }, { $group: { _id: { module: '$challengeSnapshot.module', isCorrect: '$isCorrect' }, count: { $sum: 1 } } }]),
      attempts.find({ userId }).sort({ createdAt: -1, _id: -1 }).limit(8)
        .select('challengeSnapshot isCorrect score maxScore createdAt').lean(),
      records.find({ userId }).sort({ updatedAt: -1, _id: -1 }).limit(8)
        .select('title module algorithm updatedAt').lean(),
    ])
    const progress = calculateProgress(catalog, best, lifetime)
    res.json({ ...progress, recentActivity: recentLearning(recentAttempts, recentSaved),
      recentSavedSimulations: recentSaved.slice(0, 3).map(row => ({ id: String(row._id), title: row.title,
        module: row.module, algorithm: row.algorithm, updatedAt: row.updatedAt,
        path: `/simulators/${row.module}?saved=${row._id}` })) })
  }
}
