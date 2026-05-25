import { Router } from 'express'
import axios from 'axios'
import { requireAuth } from '../middleware/auth'
import UserPlan from '../models/UserPlan'

const router = Router()

function getMondayOfWeek(d = new Date()): Date {
  const date = new Date(d)
  const day = date.getDay()
  const diff = day === 0 ? -6 : 1 - day
  date.setDate(date.getDate() + diff)
  date.setHours(0, 0, 0, 0)
  return date
}

// GET /current — kế hoạch tuần hiện tại
router.get('/current', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).userId
    const weekStart = getMondayOfWeek()
    const plan = await UserPlan.findOne({ userId, weekStart })
    res.json(plan ?? null)
  } catch (err) { next(err) }
})

// GET / — kế hoạch theo tuần (query: weekStart=YYYY-MM-DD)
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).userId
    const weekStart = req.query.weekStart
      ? new Date(req.query.weekStart as string)
      : getMondayOfWeek()
    const plan = await UserPlan.findOne({ userId, weekStart })
    res.json(plan ?? null)
  } catch (err) { next(err) }
})

// POST /generate — gọi Python service → lưu DB → trả về plan + raw data
router.post('/generate', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).userId
    const PLAN_SERVICE = process.env.PLAN_SERVICE_URL ?? 'http://localhost:8000'

    const { data } = await axios.post(`${PLAN_SERVICE}/generate`, req.body, { timeout: 30000 })

    const weekStart = getMondayOfWeek()

    const plan = await UserPlan.findOneAndUpdate(
      { userId, weekStart },
      {
        userId,
        weekStart,
        planType:       data.workout_prediction.plan_type,
        planLabel:      data.workout_prediction.plan_type,
        confidence:     data.workout_prediction.confidence,
        targetCalories: data.health_metrics.target_calories,
        macro: {
          proteinG: data.health_metrics.macro.protein_g,
          carbG:    data.health_metrics.macro.carb_g,
          fatG:     data.health_metrics.macro.fat_g,
        },
        isAIGenerated: true,
        days: [],
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    res.json({ plan, raw: data })
  } catch (err) { next(err) }
})

// PATCH /:planId/days/:date/workouts/:workoutId — đánh dấu bài tập hoàn thành
router.patch('/:planId/days/:date/workouts/:workoutId', requireAuth, async (req, res, next) => {
  try {
    const plan = await UserPlan.findById(req.params.planId)
    if (!plan) return res.status(404).json({ error: 'Plan not found' })

    const day = plan.days.find(d => d.date.toISOString().startsWith(req.params.date))
    if (!day) return res.status(404).json({ error: 'Day not found' })

    const wo = day.workouts.find(w => w.workoutId.toString() === req.params.workoutId)
    if (!wo) return res.status(404).json({ error: 'Workout not found in day' })

    wo.completed = true
    wo.completedAt = new Date()
    await plan.save()
    res.json(plan)
  } catch (err) { next(err) }
})

// PATCH /:planId/days/:date/meals/:mealId — đánh dấu bữa ăn đã ăn
router.patch('/:planId/days/:date/meals/:mealId', requireAuth, async (req, res, next) => {
  try {
    const plan = await UserPlan.findById(req.params.planId)
    if (!plan) return res.status(404).json({ error: 'Plan not found' })

    const day = plan.days.find(d => d.date.toISOString().startsWith(req.params.date))
    if (!day) return res.status(404).json({ error: 'Day not found' })

    const meal = day.meals.find(m => m.mealId.toString() === req.params.mealId)
    if (!meal) return res.status(404).json({ error: 'Meal not found in day' })

    meal.eaten = true
    meal.eatenAt = new Date()
    await plan.save()
    res.json(plan)
  } catch (err) { next(err) }
})

// DELETE /:planId — xoá kế hoạch
router.delete('/:planId', requireAuth, async (req, res, next) => {
  try {
    await UserPlan.findByIdAndDelete(req.params.planId)
    res.json({ success: true })
  } catch (err) { next(err) }
})

export default router
