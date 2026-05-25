import { Router } from 'express'
import { requireAuth } from '../middleware/auth'
import Workout from '../models/Workout'

const router = Router()

// GET / — danh sách bài tập (query: category, difficulty, limit, page)
router.get('/', async (req, res, next) => {
  try {
    const { category, difficulty, limit = 20, page = 1 } = req.query
    const filter: Record<string, any> = {}
    if (category) filter.category = category
    if (difficulty) filter.difficulty = difficulty

    const skip = (Number(page) - 1) * Number(limit)
    const [items, total] = await Promise.all([
      Workout.find(filter).skip(skip).limit(Number(limit)).sort({ createdAt: -1 }),
      Workout.countDocuments(filter),
    ])
    res.json({ items, total, page: Number(page), limit: Number(limit) })
  } catch (err) { next(err) }
})

// GET /:id — chi tiết
router.get('/:id', async (req, res, next) => {
  try {
    const item = await Workout.findById(req.params.id)
    if (!item) return res.status(404).json({ error: 'Workout not found' })
    res.json(item)
  } catch (err) { next(err) }
})

// POST / — tạo mới
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const item = await Workout.create({ ...req.body, createdBy: (req as any).userId })
    res.status(201).json(item)
  } catch (err) { next(err) }
})

// PATCH /:id — cập nhật
router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const item = await Workout.findByIdAndUpdate(req.params.id, req.body, { new: true })
    if (!item) return res.status(404).json({ error: 'Workout not found' })
    res.json(item)
  } catch (err) { next(err) }
})

// DELETE /:id — xoá
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    await Workout.findByIdAndDelete(req.params.id)
    res.json({ success: true })
  } catch (err) { next(err) }
})

export default router
