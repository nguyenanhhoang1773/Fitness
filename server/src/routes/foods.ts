import { Router } from 'express'
import Food from '../models/Food'

const router = Router()

// GET / — list (query: suitable_meal, goal_suitability, category, limit, page)
router.get('/', async (req, res, next) => {
  try {
    const { suitable_meal, goal_suitability, category, name, limit = 20, page = 1 } = req.query
    const filter: Record<string, any> = {}
    if (suitable_meal)    filter.suitable_meal    = { $in: [String(suitable_meal)] }
    if (goal_suitability) filter.goal_suitability = { $in: [String(goal_suitability)] }
    if (category)         filter.category         = { $regex: new RegExp(String(category), 'i') }
    if (name)             filter.name             = { $regex: new RegExp(String(name), 'i') }

    const skip = (Number(page) - 1) * Number(limit)
    const [items, total] = await Promise.all([
      Food.find(filter).skip(skip).limit(Number(limit)).sort({ name: 1 }),
      Food.countDocuments(filter),
    ])
    res.json({ items, total, page: Number(page), limit: Number(limit) })
  } catch (err) { next(err) }
})

// GET /:id — detail
router.get('/:id', async (req, res, next) => {
  try {
    const item = await Food.findById(req.params.id)
    if (!item) return res.status(404).json({ error: 'Food not found' })
    res.json(item)
  } catch (err) { next(err) }
})

export default router
