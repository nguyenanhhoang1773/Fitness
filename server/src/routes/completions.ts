import { Router } from 'express'
import { requireAuth } from '../middleware/auth'
import DayCompletion from '../models/DayCompletion'

const router = Router()

function todayKeyInVietnam() {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Ho_Chi_Minh',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())

  const get = (type: string) => parts.find(part => part.type === type)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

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
    if (String(date) !== todayKeyInVietnam()) {
      return res.status(403).json({ error: 'Only today exercises can be completed' })
    }
    const doc = await DayCompletion.findOneAndUpdate(
      { userId, date },
      { $set: { completedExerciseIds: completedExerciseIds ?? [] } },
      { upsert: true, new: true }
    )
    res.json({ completedExerciseIds: doc.completedExerciseIds })
  } catch (err) { next(err) }
})

export default router
