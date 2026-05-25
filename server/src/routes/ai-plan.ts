import { Router } from 'express'
import { requireAuth } from '../middleware/auth'
import SavedAIPlan from '../models/SavedAIPlan'

const router = Router()

// POST / — upsert the user's saved AI plan (one plan per user)
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const userId  = (req as any).userId
    const { planData } = req.body
    if (!planData) return res.status(400).json({ error: 'planData required' })

    await SavedAIPlan.findOneAndUpdate(
      { userId },
      { userId, planData },
      { upsert: true, new: true },
    )
    res.json({ success: true })
  } catch (err) { next(err) }
})

// GET /latest — return the user's latest saved plan
router.get('/latest', requireAuth, async (req, res, next) => {
  try {
    const userId = (req as any).userId
    const saved  = await SavedAIPlan.findOne({ userId }).sort({ updatedAt: -1 })
    if (!saved) return res.status(404).json({ error: 'No plan found' })
    res.json({ planData: saved.planData })
  } catch (err) { next(err) }
})

export default router
