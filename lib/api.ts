import { useAuth } from '@clerk/clerk-expo'
import { useCallback } from 'react'

export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001'

type ApiRequestInit = RequestInit & { timeoutMs?: number }

export function useApi() {
  const { getToken } = useAuth()

  const authFetch = useCallback(
    async <T = unknown>(path: string, options: RequestInit = {}): Promise<T> => {
      const { timeoutMs = 15000, ...fetchOptions } = options as ApiRequestInit
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), timeoutMs)
      try {
        // Race getToken against a 3s timeout — Clerk can hang on slow networks
        const token = await Promise.race([
          getToken(),
          new Promise<null>(resolve => setTimeout(() => resolve(null), 3000)),
        ]).catch(() => null)
        const res = await fetch(`${API_URL}${path}`, {
          ...fetchOptions,
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(fetchOptions.headers ?? {}),
          },
        })
        if (!res.ok) {
          const body = await res.text().catch(() => '')
          let message = body
          try {
            const parsed = JSON.parse(body)
            message = parsed.error ?? parsed.detail ?? body
          } catch {}
          throw new Error(message || `API ${res.status}`)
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
