import { Router } from 'express'
import { requireAuth } from '../middleware/auth'
import User from '../models/User'

const router = Router()

// POST / — tạo hoặc đồng bộ user (clerkId lấy từ JWT, không tin body)
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const clerkId = (req as any).userId
    const { name, email, avatarUrl } = req.body
    const user = await User.findOneAndUpdate(
      { clerkId },
      { $set: { clerkId, name, email, avatarUrl } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )
    res.status(201).json(user)
  } catch (err) { next(err) }
})

// GET /me — profile của user hiện tại
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findOne({ clerkId: (req as any).userId })
    if (!user) return res.status(404).json({ error: 'User not found' })
    res.json(user)
  } catch (err) { next(err) }
})

// PATCH /me — cập nhật profile
router.patch('/me', requireAuth, async (req, res, next) => {
  try {
    const allowed = ['name', 'location', 'avatarUrl', 'height', 'currentWeight',
      'goalWeight', 'startWeight', 'age', 'gender', 'goal', 'activityLevel',
      'fitnessLevel', 'dailyCalories']
    const updates: Record<string, any> = {}
    allowed.forEach(k => { if (req.body[k] !== undefined) updates[k] = req.body[k] })

    const user = await User.findOneAndUpdate(
      { clerkId: (req as any).userId },
      updates,
      { new: true }
    )
    if (!user) return res.status(404).json({ error: 'User not found' })
    res.json(user)
  } catch (err) { next(err) }
})

// GET /:id — profile public của user khác
router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
      .select('name avatarUrl location followers following')
    if (!user) return res.status(404).json({ error: 'User not found' })
    res.json(user)
  } catch (err) { next(err) }
})

// POST /:id/follow
router.post('/:id/follow', requireAuth, async (req, res, next) => {
  try {
    const [me, target] = await Promise.all([
      User.findOne({ clerkId: (req as any).userId }),
      User.findById(req.params.id),
    ])
    if (!me || !target) return res.status(404).json({ error: 'User not found' })
    if (!me.following.includes(target._id as any)) {
      me.following.push(target._id as any)
      target.followers.push(me._id as any)
      await Promise.all([me.save(), target.save()])
    }
    res.json({ success: true })
  } catch (err) { next(err) }
})

// DELETE /:id/follow
router.delete('/:id/follow', requireAuth, async (req, res, next) => {
  try {
    const [me, target] = await Promise.all([
      User.findOne({ clerkId: (req as any).userId }),
      User.findById(req.params.id),
    ])
    if (!me || !target) return res.status(404).json({ error: 'User not found' })
    me.following = me.following.filter(id => !id.equals(target._id as any)) as any
    target.followers = target.followers.filter(id => !id.equals(me._id as any)) as any
    await Promise.all([me.save(), target.save()])
    res.json({ success: true })
  } catch (err) { next(err) }
})

export default router
