import { ClerkProvider, useAuth, useUser } from '@clerk/clerk-expo'
import { Slot, useRouter, useSegments } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import * as SecureStore from 'expo-secure-store'
import { useEffect, useRef } from 'react'
import { API_URL } from '../lib/api'
import { useAppStore } from '../store/useAppStore'

const tokenCache = {
  async getToken(key: string) {
    return SecureStore.getItemAsync(key)
  },
  async saveToken(key: string, value: string) {
    return SecureStore.setItemAsync(key, value)
  },
  async deleteToken(key: string) {
    return SecureStore.deleteItemAsync(key)
  },
}

function InitialLayout() {
  const { isSignedIn, isLoaded, getToken } = useAuth()
  const { user } = useUser()
  const segments = useSegments()
  const router = useRouter()
  const syncedRef = useRef(false)
  const { setAIPlan } = useAppStore()

  // Clear store on sign-out so next user starts fresh
  useEffect(() => {
    if (!isSignedIn) setAIPlan(null)
  }, [isSignedIn])

  // Sync Clerk user (including Google profile) to backend DB
  useEffect(() => {
    if (!isSignedIn) {
      syncedRef.current = false
      return
    }
    if (!user || syncedRef.current) return
    syncedRef.current = true

    ;(async () => {
      try {
        const token = await getToken()
        await fetch(`${API_URL}/api/users`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: user.fullName ?? user.firstName ?? 'User',
            email: user.primaryEmailAddress?.emailAddress ?? '',
            avatarUrl: user.imageUrl ?? '',
          }),
        })
      } catch (e) {
        console.warn('User sync failed:', e)
      }
    })()
  }, [isSignedIn, user])

  // Route guard
  useEffect(() => {
    if (!isLoaded) return
    const inAuthGroup = segments[0] === '(auth)'
    if (isSignedIn && inAuthGroup) router.replace('/(tabs)')
    else if (!isSignedIn && !inAuthGroup) router.replace('/(auth)/sign-in')
  }, [isSignedIn, isLoaded])

  return (
    <>
      <Slot />
      <StatusBar style="light" />
    </>
  )
}

export default function RootLayout() {
  return (
    <ClerkProvider
      publishableKey={process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY!}
      tokenCache={tokenCache}
    >
      <InitialLayout />
    </ClerkProvider>
  )
}
