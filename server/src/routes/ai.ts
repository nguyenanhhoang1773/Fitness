import { Router } from 'express'
import { requireAuth } from '../middleware/auth'
import { anthropic, FITNESS_SYSTEM_PROMPT } from '../lib/anthropic'

const router = Router()

// POST /chat — SSE streaming chat với Claude AI coach
router.post('/chat', requireAuth, async (req, res, next) => {
  try {
    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(503).json({ error: 'ANTHROPIC_API_KEY chưa được cấu hình' })
    }

    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')

    const stream = await anthropic.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 2048,
      system: FITNESS_SYSTEM_PROMPT,
      messages: [{ role: 'user', content: req.body.message }],
    })

    for await (const chunk of stream) {
      if (chunk.type === 'content_block_delta') {
        res.write(`data: ${JSON.stringify(chunk.delta)}\n\n`)
      }
    }
    res.write('data: [DONE]\n\n')
    res.end()
  } catch (err) { next(err) }
})

export default router
