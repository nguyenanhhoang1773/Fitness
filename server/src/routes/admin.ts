import { Router } from 'express'
import { Model } from 'mongoose'
import User from '../models/User'
import Exercise from '../models/Exercise'
import Food from '../models/Food'
import UserPlan from '../models/UserPlan'

const router = Router()

const resources = {
  users: User,
  exercises: Exercise,
  foods: Food,
  plans: UserPlan,
} as const

type ResourceName = keyof typeof resources

function getModel(name: string): Model<any> | undefined {
  return resources[name as ResourceName] as Model<any> | undefined
}

function pickBody(resource: ResourceName, body: Record<string, any>) {
  const fields: Record<ResourceName, string[]> = {
    users: [
      'clerkId', 'name', 'email', 'avatarUrl', 'location', 'startWeight',
      'currentWeight', 'goalWeight', 'height', 'age', 'gender', 'dailyCalories',
      'fitnessLevel', 'activityLevel', 'goal',
    ],
    exercises: [
      'exercise_id', 'name', 'name_vi', 'location', 'muscle_group', 'equipment',
      'difficulty', 'calories_burn_per_min', 'suitable_goals', 'suitable_level',
      'movement_type', 'alternatives', 'instructions', 'image_url',
    ],
    foods: [
      'name', 'category', 'calories_100g', 'protein_100g', 'carb_100g',
      'fat_100g', 'fiber_100g', 'suitable_meal', 'goal_suitability',
      'ingredients', 'recipe', 'image_url', 'notes', 'name_norm',
    ],
    plans: [
      'userId', 'weekStart', 'planType', 'planLabel', 'confidence',
      'targetCalories', 'macro', 'days', 'isAIGenerated',
    ],
  }

  const result: Record<string, any> = {}
  for (const field of fields[resource]) {
    if (body[field] !== undefined) result[field] = body[field]
  }
  return result
}

router.get('/dashboard', async (_req, res, next) => {
  try {
    const [users, exercises, foods, plans] = await Promise.all([
      User.countDocuments(),
      Exercise.countDocuments(),
      Food.countDocuments(),
      UserPlan.countDocuments(),
    ])

    const [userAgg, exerciseAgg, foodAgg, planAgg] = await Promise.all([
      User.aggregate([{ $group: { _id: null, avgCalories: { $avg: '$dailyCalories' } } }]),
      Exercise.countDocuments({ difficulty: 'advanced' }),
      Food.aggregate([{ $group: { _id: null, avgProtein: { $avg: '$protein_100g' } } }]),
      UserPlan.aggregate([{ $group: { _id: null, avgConfidence: { $avg: '$confidence' } } }]),
    ])

    const recent = await Promise.all([
      User.find().sort({ updatedAt: -1 }).limit(2).select('name email goal updatedAt').lean(),
      Exercise.find().sort({ updatedAt: -1 }).limit(2).select('name name_vi muscle_group updatedAt').lean(),
      Food.find().sort({ updatedAt: -1 }).limit(2).select('name category updatedAt').lean(),
      UserPlan.find().sort({ updatedAt: -1 }).limit(2).select('userId planLabel planType updatedAt').lean(),
    ])

    res.json({
      counts: { users, exercises, foods, plans },
      metrics: {
        avgCalories: userAgg[0]?.avgCalories ?? 0,
        advancedExercises: exerciseAgg,
        avgProtein: foodAgg[0]?.avgProtein ?? 0,
        avgPlanConfidence: planAgg[0]?.avgConfidence ?? 0,
      },
      recent: recent.flatMap((items, index) => {
        const types = ['Người dùng', 'Bài tập', 'Món ăn', 'Kế hoạch']
        return items.map(item => ({ type: types[index], item }))
      }),
    })
  } catch (err) { next(err) }
})

router.get('/:resource', async (req, res, next) => {
  try {
    const model = getModel(req.params.resource)
    if (!model) return res.status(404).json({ error: 'Unknown admin resource' })

    const limit = Math.min(Number(req.query.limit ?? 100), 500)
    const page = Math.max(Number(req.query.page ?? 1), 1)
    const skip = (page - 1) * limit
    const [items, total] = await Promise.all([
      model.find().sort({ updatedAt: -1 }).skip(skip).limit(limit).lean(),
      model.countDocuments(),
    ])

    res.json({ items, total, page, limit })
  } catch (err) { next(err) }
})

router.post('/:resource', async (req, res, next) => {
  try {
    const model = getModel(req.params.resource)
    if (!model) return res.status(404).json({ error: 'Unknown admin resource' })

    const resource = req.params.resource as ResourceName
    const item = await model.create(pickBody(resource, req.body))
    res.status(201).json(item)
  } catch (err) { next(err) }
})

router.patch('/:resource/:id', async (req, res, next) => {
  try {
    const model = getModel(req.params.resource)
    if (!model) return res.status(404).json({ error: 'Unknown admin resource' })

    const resource = req.params.resource as ResourceName
    const item = await model.findByIdAndUpdate(req.params.id, pickBody(resource, req.body), {
      new: true,
      runValidators: true,
    })
    if (!item) return res.status(404).json({ error: 'Item not found' })
    res.json(item)
  } catch (err) { next(err) }
})

router.delete('/:resource/:id', async (req, res, next) => {
  try {
    const model = getModel(req.params.resource)
    if (!model) return res.status(404).json({ error: 'Unknown admin resource' })

    const item = await model.findByIdAndDelete(req.params.id)
    if (!item) return res.status(404).json({ error: 'Item not found' })
    res.json({ success: true })
  } catch (err) { next(err) }
})

export default router
