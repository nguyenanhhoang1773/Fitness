import { Router } from 'express'
import { requireAuth } from '../middleware/auth'
import SavedAIPlan from '../models/SavedAIPlan'

const router = Router()
const DAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

function startOfDay(from = new Date()): Date {
  const date = new Date(from)
  date.setHours(0, 0, 0, 0)
  return date
}

function addDays(from: Date, days: number): Date {
  const date = new Date(from)
  date.setDate(from.getDate() + days)
  return date
}

function dateFromKey(value?: string): Date | null {
  if (!value) return null
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return null
  return new Date(year, month - 1, day)
}

function toDateStr(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function normalizePlanForStartDate(planData: any, fallbackStart = new Date()) {
  if (!planData || typeof planData !== 'object') return planData

  const start = startOfDay(dateFromKey(planData.week_start) ?? fallbackStart)
  const withCurrentDates = (days: any[] = []) => days.map((day, idx) => {
    const date = addDays(start, idx)
    return {
      ...day,
      label: DAY_LABELS[date.getDay()] ?? day.label,
      num: date.getDate(),
      date: toDateStr(date),
    }
  })

  return {
    ...planData,
    week_start: toDateStr(start),
    created_at: planData.created_at ?? new Date(fallbackStart).toISOString(),
    workout_days: Array.isArray(planData.workout_days) ? withCurrentDates(planData.workout_days) : planData.workout_days,
    meal_days: Array.isArray(planData.meal_days) ? withCurrentDates(planData.meal_days) : planData.meal_days,
  }
}

router.post('/', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).userId
    const { planData } = req.body
    if (!planData) return res.status(400).json({ error: 'planData required' })

    const normalizedPlan = normalizePlanForStartDate(planData)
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

    const normalizedPlan = normalizePlanForStartDate(saved.planData, (saved as any).createdAt ?? new Date())
    if (JSON.stringify(normalizedPlan) !== JSON.stringify(saved.planData)) {
      saved.planData = normalizedPlan
      await saved.save()
    }

    res.json({ planData: normalizedPlan })
  } catch (err) { next(err) }
})

export default router
