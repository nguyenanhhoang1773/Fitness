import { useAuth } from '@clerk/clerk-expo'
import { useCallback } from 'react'

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001'

export function useApi() {
  const { getToken } = useAuth()

  const authFetch = useCallback(
    async <T = unknown>(path: string, options: RequestInit = {}): Promise<T> => {
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), 15000)
      try {
        // Race getToken against a 3s timeout — Clerk can hang on slow networks
        const token = await Promise.race([
          getToken(),
          new Promise<null>(resolve => setTimeout(() => resolve(null), 3000)),
        ]).catch(() => null)
        const res = await fetch(`${API_URL}${path}`, {
          ...options,
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(options.headers ?? {}),
          },
        })
        if (!res.ok) {
          const body = await res.text().catch(() => '')
          throw new Error(`API ${res.status}: ${body}`)
        }
        return res.json() as Promise<T>
      } finally {
        clearTimeout(timer)
      }
    },
    [getToken],
  )

  return { authFetch }
}
