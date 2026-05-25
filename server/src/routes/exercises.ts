import { Router } from 'express'
import Exercise from '../models/Exercise'

const router = Router()

// GET / — list (query: muscle_group, difficulty, limit, page)
router.get('/', async (req, res, next) => {
  try {
    const { muscle_group, difficulty, location, suitable_level, name, limit = 20, page = 1 } = req.query
    const filter: Record<string, any> = {}
    if (muscle_group)   filter.muscle_group   = { $regex: new RegExp(String(muscle_group), 'i') }
    if (difficulty)     filter.difficulty      = difficulty
    if (location)       filter.location        = { $in: [String(location)] }
    if (suitable_level) filter.suitable_level  = { $in: [String(suitable_level)] }
    if (name)           filter.$or             = [
      { name:    { $regex: new RegExp(String(name), 'i') } },
      { name_vi: { $regex: new RegExp(String(name), 'i') } },
    ]

    const skip = (Number(page) - 1) * Number(limit)
    const [items, total] = await Promise.all([
      Exercise.find(filter).skip(skip).limit(Number(limit)).sort({ name: 1 }),
      Exercise.countDocuments(filter),
    ])
    res.json({ items, total, page: Number(page), limit: Number(limit) })
  } catch (err) { next(err) }
})

// GET /:id — detail
router.get('/:id', async (req, res, next) => {
  try {
    const item = await Exercise.findById(req.params.id)
    if (!item) return res.status(404).json({ error: 'Exercise not found' })
    res.json(item)
  } catch (err) { next(err) }
})

export default router
