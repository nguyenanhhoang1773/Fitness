import { Request, Response, NextFunction } from 'express'

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization
  const token = authHeader?.split(' ')[1]

  if (!token) {
    // No token at all — dev fallback
    if (process.env.NODE_ENV === 'development') {
      (req as any).userId = 'dev_user'
      return next()
    }
    return res.status(401).json({ error: 'Unauthorized' })
  }

  // Always decode the JWT `sub` field — this is the stable Clerk user ID.
  // Using the raw token as userId was wrong: JWT changes every session,
  // so DB lookups would always miss the stored data.
  try {
    const payload = JSON.parse(
      Buffer.from(token.split('.')[1], 'base64url').toString()
    )
    if (!payload.sub) throw new Error('No sub in token')
    ;(req as any).userId = payload.sub
    next()
  } catch {
    res.status(401).json({ error: 'Invalid token' })
  }
}
