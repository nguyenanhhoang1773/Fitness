import { Router } from 'express'
import { Types } from 'mongoose'
import UserSchedule from '../models/UserSchedule'
import Exercise from '../models/Exercise'
import Food from '../models/Food'
import { requireAuth } from '../middleware/auth'

const router = Router()

function getWeekStart(from: Date = new Date()): Date {
  // Use UTC dates to be timezone-agnostic
  const utcDay = from.getUTCDay()
  const diff   = utcDay === 0 ? -6 : 1 - utcDay
  return new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate() + diff))
}

function dayDateUTC(weekStart: Date, offset: number): Date {
  return new Date(Date.UTC(weekStart.getUTCFullYear(), weekStart.getUTCMonth(), weekStart.getUTCDate() + offset))
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Mon–Sun pattern (index 0=Mon)
const WEEK_PATTERN = [
  { isRest: false, muscles: 'chest|shoulder|pec',      label: 'T2', time: '07:00' },
  { isRest: false, muscles: 'back|bicep|lat|arm|lưng', label: 'T3', time: '17:00' },
  { isRest: true,  muscles: '',                         label: 'T4', time: '' },
  { isRest: false, muscles: 'leg|quad|hamstring|glute|chân', label: 'T5', time: '07:00' },
  { isRest: false, muscles: 'core|abs|cardio|bụng',    label: 'T6', time: '17:00' },
  { isRest: false, muscles: 'chest|back|shoulder',     label: 'T7', time: '09:00' },
  { isRest: true,  muscles: '',                         label: 'CN', time: '' },
]

async function populateSchedule(id: string) {
  return UserSchedule
    .findById(id)
    .populate('days.exercises.exerciseId')
    .populate('days.foods.foodId')
}

// POST /generate
router.post('/generate', requireAuth, async (req, res, next) => {
  try {
    const userId      = (req as any).userId
    const { fitnessLevel = 'beginner', location = 'Phòng tập' } = req.body
    const weekStart   = getWeekStart()

    // Pre-fetch food pools
    const [breakfastPool, lunchPool, dinnerPool] = await Promise.all([
      Food.find({ suitable_meal: { $in: ['breakfast'] } }).lean(),
      Food.find({ suitable_meal: { $in: ['lunch'] } }).lean(),
      Food.find({ category: { $regex: /main_dish|vegetable/i } }).lean(),
    ])

    const days = []

    for (let i = 0; i < 7; i++) {
      const pat  = WEEK_PATTERN[i]
      const date = dayDateUTC(weekStart, i)

      // ── Exercises ─────────────────────────────────────────────────────────
      const exercises: any[] = []
      if (!pat.isRest && pat.muscles) {
        const exFilter: any = {
          suitable_level: { $in: [fitnessLevel] },
          muscle_group:   { $regex: new RegExp(pat.muscles, 'i') },
        }
        if (location) exFilter.location = { $in: [location] }

        let pool = await Exercise.find(exFilter).limit(20).lean()
        // Fallback: drop location filter if not enough results
        if (pool.length < 2) {
          pool = await Exercise.find({
            suitable_level: { $in: [fitnessLevel] },
            muscle_group:   { $regex: new RegExp(pat.muscles, 'i') },
          }).limit(20).lean()
        }
        const picked = shuffle(pool).slice(0, 3)
        for (const ex of picked) {
          exercises.push({ exerciseId: ex._id, scheduledTime: pat.time, completed: false })
        }
      }

      // ── Foods ──────────────────────────────────────────────────────────────
      const foods: any[] = []
      const bfCount     = pat.isRest ? 1 : 2
      const mealCount   = pat.isRest ? 1 : 2

      for (const f of shuffle(breakfastPool).slice(0, bfCount)) {
        foods.push({ foodId: f._id, mealType: 'breakfast', scheduledTime: '07:00', servingG: 200, eaten: false })
      }
      for (const f of shuffle(lunchPool).slice(0, mealCount)) {
        foods.push({ foodId: f._id, mealType: 'lunch', scheduledTime: '12:00', servingG: 250, eaten: false })
      }
      for (const f of shuffle(dinnerPool).slice(0, mealCount)) {
        foods.push({ foodId: f._id, mealType: 'dinner', scheduledTime: '19:00', servingG: 250, eaten: false })
      }

      days.push({ date, dayLabel: pat.label, isRestDay: pat.isRest, exercises, foods })
    }

    const saved = await UserSchedule.findOneAndUpdate(
      { userId, weekStart },
      { userId, weekStart, fitnessLevel, location, days },
      { upsert: true, new: true },
    )

    res.json(await populateSchedule(String(saved!._id)))
  } catch (err) { next(err) }
})

// GET /current
router.get('/current', requireAuth, async (req, res, next) => {
  try {
    const userId    = (req as any).userId
    const weekStart = getWeekStart()
    const schedule  = await UserSchedule.findOne({ userId, weekStart })
    if (!schedule) return res.json(null)
    res.json(await populateSchedule(String(schedule._id)))
  } catch (err) { next(err) }
})

// GET /?weekStart=YYYY-MM-DD
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const userId    = (req as any).userId
    const weekStart = req.query.weekStart
      ? new Date(String(req.query.weekStart))
      : getWeekStart()
    const schedule  = await UserSchedule.findOne({ userId, weekStart })
    if (!schedule) return res.json(null)
    res.json(await populateSchedule(String(schedule._id)))
  } catch (err) { next(err) }
})

// PATCH /:id/days/:dateStr/exercises/:exerciseId/complete
router.patch('/:id/days/:dateStr/exercises/:exerciseId/complete', requireAuth, async (req, res, next) => {
  try {
    const schedule = await UserSchedule.findById(req.params.id)
    if (!schedule) return res.status(404).json({ error: 'Not found' })
    const day = schedule.days.find(d => d.date.toISOString().split('T')[0] === req.params.dateStr)
    if (!day) return res.status(404).json({ error: 'Day not found' })
    const ex = day.exercises.find(e => e.exerciseId.toString() === req.params.exerciseId)
    if (!ex) return res.status(404).json({ error: 'Exercise not found' })
    ex.completed   = true
    ex.completedAt = new Date()
    await schedule.save()
    res.json({ ok: true })
  } catch (err) { next(err) }
})

// PATCH /:id/days/:dateStr/foods/:foodId/eaten
router.patch('/:id/days/:dateStr/foods/:foodId/eaten', requireAuth, async (req, res, next) => {
  try {
    const schedule = await UserSchedule.findById(req.params.id)
    if (!schedule) return res.status(404).json({ error: 'Not found' })
    const day = schedule.days.find(d => d.date.toISOString().split('T')[0] === req.params.dateStr)
    if (!day) return res.status(404).json({ error: 'Day not found' })
    const food = day.foods.find(f => f.foodId.toString() === req.params.foodId)
    if (!food) return res.status(404).json({ error: 'Food not found' })
    food.eaten   = true
    food.eatenAt = new Date()
    await schedule.save()
    res.json({ ok: true })
  } catch (err) { next(err) }
})

// POST /:id/days/:dateStr/exercises/:exerciseId/swap
router.post('/:id/days/:dateStr/exercises/:exerciseId/swap', requireAuth, async (req, res, next) => {
  try {
    const { newExerciseId } = req.body
    if (!newExerciseId) return res.status(400).json({ error: 'newExerciseId required' })
    const schedule = await UserSchedule.findById(req.params.id)
    if (!schedule) return res.status(404).json({ error: 'Not found' })
    const day = schedule.days.find(d => d.date.toISOString().split('T')[0] === req.params.dateStr)
    if (!day) return res.status(404).json({ error: 'Day not found' })
    const exIdx = day.exercises.findIndex(e => e.exerciseId.toString() === req.params.exerciseId)
    if (exIdx === -1) return res.status(404).json({ error: 'Exercise not found' })
    day.exercises[exIdx].exerciseId = new Types.ObjectId(newExerciseId)
    day.exercises[exIdx].completed  = false
    day.exercises[exIdx].completedAt = undefined
    await schedule.save()
    res.json(await populateSchedule(String(schedule._id)))
  } catch (err) { next(err) }
})

// POST /:id/days/:dateStr/foods/:foodId/swap
router.post('/:id/days/:dateStr/foods/:foodId/swap', requireAuth, async (req, res, next) => {
  try {
    const { newFoodId } = req.body
    if (!newFoodId) return res.status(400).json({ error: 'newFoodId required' })
    const schedule = await UserSchedule.findById(req.params.id)
    if (!schedule) return res.status(404).json({ error: 'Not found' })
    const day = schedule.days.find(d => d.date.toISOString().split('T')[0] === req.params.dateStr)
    if (!day) return res.status(404).json({ error: 'Day not found' })
    const foodIdx = day.foods.findIndex(f => f.foodId.toString() === req.params.foodId)
    if (foodIdx === -1) return res.status(404).json({ error: 'Food not found' })
    day.foods[foodIdx].foodId = new Types.ObjectId(newFoodId)
    day.foods[foodIdx].eaten  = false
    day.foods[foodIdx].eatenAt = undefined
    await schedule.save()
    res.json(await populateSchedule(String(schedule._id)))
  } catch (err) { next(err) }
})

// GET /alternatives/exercises/:exerciseId
router.get('/alternatives/exercises/:exerciseId', requireAuth, async (req, res, next) => {
  try {
    const original = await Exercise.findById(req.params.exerciseId).lean()
    if (!original) return res.status(404).json({ error: 'Not found' })
    const keyword = (original.muscle_group ?? '').split(/[\s,/]+/)[0]
    const alts = await Exercise.find({
      _id:          { $ne: original._id },
      muscle_group: { $regex: new RegExp(keyword, 'i') },
    }).limit(10).lean()
    res.json(alts)
  } catch (err) { next(err) }
})

// GET /alternatives/foods/:foodId
router.get('/alternatives/foods/:foodId', requireAuth, async (req, res, next) => {
  try {
    const original = await Food.findById(req.params.foodId).lean()
    if (!original) return res.status(404).json({ error: 'Not found' })
    const filter: any = { _id: { $ne: original._id } }
    if (original.category) filter.category = original.category
    else if (original.suitable_meal?.length) filter.suitable_meal = { $in: original.suitable_meal }
    const alts = await Food.find(filter).limit(10).lean()
    res.json(alts)
  } catch (err) { next(err) }
})

export default router
