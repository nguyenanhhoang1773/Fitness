import { Router } from 'express'
import { requireAuth } from '../middleware/auth'
import Progress from '../models/Progress'
import DayCompletion from '../models/DayCompletion'
import SavedAIPlan from '../models/SavedAIPlan'

const router = Router()
const DAY_LABELS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

function startOfLocalDay(d = new Date()): Date {
  const date = new Date(d)
  date.setHours(0, 0, 0, 0)
  return date
}

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d)
  next.setDate(d.getDate() + days)
  return next
}

function getPlanDayIndex(date: Date, planStartKey?: string): number {
  if (!planStartKey) return -1
  const [year, month, day] = planStartKey.split('-').map(Number)
  if (!year || !month || !day) return -1

  const start = startOfLocalDay(new Date(year, month - 1, day))
  const current = startOfLocalDay(date)
  const diffDays = Math.floor((current.getTime() - start.getTime()) / 86400000)
  return diffDays >= 0 && diffDays < 7 ? diffDays : -1
}

function getMondayFirstWeekday(date: Date): number {
  const day = date.getDay()
  return day === 0 ? 6 : day - 1
}

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).userId
    const filter: Record<string, any> = { userId }

    if (req.query.from || req.query.to) {
      filter.date = {}
      if (req.query.from) filter.date.$gte = new Date(req.query.from as string)
      if (req.query.to) filter.date.$lte = new Date(req.query.to as string)
    }

    const items = await Progress.find(filter).sort({ date: -1 }).limit(90)
    res.json(items)
  } catch (err) { next(err) }
})

router.post('/checkin', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).userId
    const today = startOfLocalDay()

    const entry = await Progress.findOneAndUpdate(
      { userId, date: today },
      { userId, date: today, ...req.body },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    )
    res.json(entry)
  } catch (err) { next(err) }
})

router.get('/summary', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).userId
    const today = startOfLocalDay()
    const queryMonth = Number(req.query.month)
    const queryYear = Number(req.query.year)
    const summaryMonth = Number.isInteger(queryMonth) && queryMonth >= 1 && queryMonth <= 12
      ? queryMonth
      : today.getMonth() + 1
    const summaryYear = Number.isInteger(queryYear) && queryYear >= 1970 && queryYear <= 3000
      ? queryYear
      : today.getFullYear()
    const monthStart = new Date(summaryYear, summaryMonth - 1, 1)
    const monthEnd = new Date(summaryYear, summaryMonth, 0)
    const monthStartKey = toDateKey(monthStart)
    const monthEndKey = toDateKey(monthEnd)

    const [records, completions, savedPlan] = await Promise.all([
      Progress.find({ userId, date: { $gte: monthStart, $lte: monthEnd } }).sort({ date: 1 }).lean(),
      DayCompletion.find({ userId, date: { $gte: monthStartKey, $lte: monthEndKey } }).sort({ date: 1 }).lean(),
      SavedAIPlan.findOne({ userId }).sort({ updatedAt: -1 }).lean(),
    ])

    const completionMap = new Map(completions.map(item => [item.date, item.completedExerciseIds ?? []]))
    const planData: any = savedPlan?.planData ?? null
    const workoutDays = Array.isArray(planData?.workout_days) ? planData.workout_days : []
    const mealDays = Array.isArray(planData?.meal_days) ? planData.meal_days : []

    const getWorkoutForDate = (date: Date) => {
      const idx = getPlanDayIndex(date, planData?.week_start)
      const workout = workoutDays[idx]
      const exercises = Array.isArray(workout?.exercises) ? workout.exercises : []
      return {
        label: workout?.label ?? DAY_LABELS[date.getDay()],
        focus: workout?.focus ?? 'Nghỉ ngơi',
        type: workout?.type ?? (exercises.length ? 'workout' : 'rest'),
        duration: workout?.duration ?? 0,
        calBurn: workout?.calBurn ?? 0,
        exercises,
      }
    }

    const buildDaySummary = (date: Date) => {
      const dateKey = toDateKey(date)
      const workout = getWorkoutForDate(date)
      const completedIds = completionMap.get(dateKey) ?? []
      const totalExercises = workout.exercises.length
      return {
        date: dateKey,
        day: date.getDate(),
        weekday: workout.label,
        focus: workout.focus,
        type: workout.type,
        totalExercises,
        completedExercises: completedIds.length,
        completedDay: totalExercises > 0 && completedIds.length >= totalExercises,
        duration: workout.duration,
        calBurn: workout.calBurn,
        exercises: workout.exercises.map((ex: any, idx: number) => ({
          id: String(ex.id ?? idx),
          name: ex.name,
          muscle: ex.muscle,
          duration_min: ex.duration_min ?? 0,
          calories_burn: ex.calories_burn ?? 0,
          completed: completedIds.includes(String(idx)) || completedIds.includes(String(ex.id)),
        })),
      }
    }

    const calendarDays = Array.from(
      { length: monthEnd.getDate() },
      (_, idx) => buildDaySummary(new Date(summaryYear, summaryMonth - 1, idx + 1)),
    )

    const completedWorkoutDays = calendarDays.filter(day => day.completedDay).length
    const completedExercises = calendarDays.reduce((sum, day) => sum + day.completedExercises, 0)
    const checkinWorkouts = records.reduce((sum, item) => sum + (item.workoutsCompleted ?? 0), 0)
    const totalCaloriesBurned = records.reduce((sum, item) => sum + (item.caloriesBurned ?? 0), 0)
    const daysWithNutritionLog = records.filter(item => (item.caloriesEaten ?? 0) > 0).length
    const totalCaloriesEaten = records.reduce((sum, item) => sum + (item.caloriesEaten ?? 0), 0)
    const avgCaloriesEaten = daysWithNutritionLog ? Math.round(totalCaloriesEaten / daysWithNutritionLog) : 0
    const weights = records.filter(item => item.weight).map(item => item.weight!)
    const latestWeight = weights.at(-1) ?? null
    const startWeight = weights[0] ?? null
    const plannedWorkoutDaysPerWeek = workoutDays.filter((day: any) => day.type === 'workout').length
    const plannedWorkouts30d = plannedWorkoutDaysPerWeek ? Math.round(plannedWorkoutDaysPerWeek * calendarDays.length / 7) : 0
    const avgPlanCalories = mealDays.length
      ? Math.round(mealDays.reduce((sum: number, day: any) => sum + (day.total_calories ?? 0), 0) / mealDays.length)
      : 0
    const avgProtein = mealDays.length
      ? Math.round(mealDays.reduce((sum: number, day: any) => sum + (day.total_protein_g ?? 0), 0) / mealDays.length)
      : 0
    const avgCarbs = mealDays.length
      ? Math.round(mealDays.reduce((sum: number, day: any) => sum + (day.total_carb_g ?? 0), 0) / mealDays.length)
      : 0
    const avgFat = mealDays.length
      ? Math.round(mealDays.reduce((sum: number, day: any) => sum + (day.total_fat_g ?? 0), 0) / mealDays.length)
      : 0

    res.json({
      days: records.length,
      totalWorkouts: Math.max(checkinWorkouts, completedWorkoutDays),
      checkinWorkouts,
      activeWorkoutDays: completedWorkoutDays,
      completedExercises,
      plannedWorkouts30d,
      totalCaloriesBurned,
      avgCaloriesEaten,
      daysWithNutritionLog,
      nutritionSource: daysWithNutritionLog ? 'progress' : 'plan',
      avgPlanCalories,
      avgProtein,
      avgCarbs,
      avgFat,
      latestWeight,
      startWeight,
      weightChange: latestWeight && startWeight ? +(latestWeight - startWeight).toFixed(1) : null,
      calendar: {
        month: summaryMonth,
        year: summaryYear,
        firstWeekday: getMondayFirstWeekday(monthStart),
        days: calendarDays,
      },
      records,
    })
  } catch (err) { next(err) }
})

export default router
