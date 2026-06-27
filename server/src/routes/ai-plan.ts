import { Router } from 'express'
import { requireAuth } from '../middleware/auth'
import SavedAIPlan from '../models/SavedAIPlan'

const router = Router()
const DAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

function getMondayOfWeek(from = new Date()): Date {
  const now = new Date(from)
  const diff = now.getDay() === 0 ? -6 : 1 - now.getDay()
  const monday = new Date(now)
  monday.setDate(now.getDate() + diff)
  monday.setHours(0, 0, 0, 0)
  return monday
}

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function normalizePlanForCurrentWeek(planData: any) {
  if (!planData || typeof planData !== 'object') return planData

  const monday = getMondayOfWeek()
  const withCurrentDates = (days: any[] = []) => days.map((day, idx) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + idx)
    return {
      ...day,
      label: DAY_LABELS[idx] ?? day.label,
      num: date.getDate(),
      date: toDateStr(date),
    }
  })

  return {
    ...planData,
    week_start: toDateStr(monday),
    workout_days: Array.isArray(planData.workout_days) ? withCurrentDates(planData.workout_days) : planData.workout_days,
    meal_days: Array.isArray(planData.meal_days) ? withCurrentDates(planData.meal_days) : planData.meal_days,
  }
}

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).userId
    const { planData } = req.body
    if (!planData) return res.status(400).json({ error: 'planData required' })

    const normalizedPlan = normalizePlanForCurrentWeek(planData)
    const saved = await SavedAIPlan.findOneAndUpdate(
      { userId },
      { userId, planData: normalizedPlan },
      { upsert: true, new: true },
    )
    res.json({ success: true, planData: saved.planData })
  } catch (err) { next(err) }
})

router.get('/latest', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).userId
    const saved = await SavedAIPlan.findOne({ userId }).sort({ updatedAt: -1 })
    if (!saved) return res.status(404).json({ error: 'No plan found' })

    const normalizedPlan = normalizePlanForCurrentWeek(saved.planData)
    if (JSON.stringify(normalizedPlan) !== JSON.stringify(saved.planData)) {
      saved.planData = normalizedPlan
      await saved.save()
    }

    res.json({ planData: normalizedPlan })
  } catch (err) { next(err) }
})

export default router
