import { Router } from 'express'
import { requireAuth } from '../middleware/auth'
import DayCompletion from '../models/DayCompletion'

const router = Router()

// GET /?date=YYYY-MM-DD — get completed exercise ids for a day
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).userId
    const { date } = req.query
    if (!date) return res.json({ completedExerciseIds: [] })
    const doc = await DayCompletion.findOne({ userId, date: String(date) })
    res.json({ completedExerciseIds: doc?.completedExerciseIds ?? [] })
  } catch (err) { next(err) }
})

// POST / — upsert completions for a day
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).userId
    const { date, completedExerciseIds } = req.body
    if (!date) return res.status(400).json({ error: 'date required' })
    const doc = await DayCompletion.findOneAndUpdate(
      { userId, date },
      { $set: { completedExerciseIds: completedExerciseIds ?? [] } },
      { upsert: true, new: true }
    )
    res.json({ completedExerciseIds: doc.completedExerciseIds })
  } catch (err) { next(err) }
})

export default router
