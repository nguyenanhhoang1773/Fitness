import { Router } from 'express'
import { requireAuth } from '../middleware/auth'
import Progress from '../models/Progress'

const router = Router()

// GET / — lịch sử check-in (query: from, to)
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).userId
    const filter: Record<string, any> = { userId }

    if (req.query.from || req.query.to) {
      filter.date = {}
      if (req.query.from) filter.date.$gte = new Date(req.query.from as string)
      if (req.query.to)   filter.date.$lte = new Date(req.query.to as string)
    }

    const items = await Progress.find(filter).sort({ date: -1 }).limit(90)
    res.json(items)
  } catch (err) { next(err) }
})

// POST /checkin — check-in ngày hôm nay
router.post('/checkin', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).userId
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const entry = await Progress.findOneAndUpdate(
      { userId, date: today },
      { userId, date: today, ...req.body },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
    res.json(entry)
  } catch (err) { next(err) }
})

// GET /summary — tổng hợp 30 ngày
router.get('/summary', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).userId
    const from = new Date()
    from.setDate(from.getDate() - 30)
    from.setHours(0, 0, 0, 0)

    const records = await Progress.find({ userId, date: { $gte: from } }).sort({ date: 1 })

    const totalWorkouts = records.reduce((s, r) => s + (r.workoutsCompleted ?? 0), 0)
    const totalCaloriesBurned = records.reduce((s, r) => s + (r.caloriesBurned ?? 0), 0)
    const avgCaloriesEaten = records.length
      ? Math.round(records.reduce((s, r) => s + (r.caloriesEaten ?? 0), 0) / records.length)
      : 0
    const weights = records.filter(r => r.weight).map(r => r.weight!)
    const latestWeight = weights.at(-1) ?? null
    const startWeight = weights[0] ?? null

    res.json({
      days: records.length,
      totalWorkouts,
      totalCaloriesBurned,
      avgCaloriesEaten,
      latestWeight,
      startWeight,
      weightChange: latestWeight && startWeight ? +(latestWeight - startWeight).toFixed(1) : null,
      records,
    })
  } catch (err) { next(err) }
})

export default router
