import { getSupabase } from './supabaseClient'
import type { User, AuthChangeEvent, Session } from '@supabase/supabase-js'
import { Capacitor } from '@capacitor/core'
import { Browser } from '@capacitor/browser'

// 앱 URL 스킴 (capacitor.config.ts의 appId와 일치)
const APP_URL_SCHEME = 'com.dropthecube.app'

export interface AuthUser {
  id: string
  email?: string
  displayName?: string
  avatarUrl?: string
  provider: 'google' | 'email'
}

export interface AuthState {
  user: AuthUser | null
  loading: boolean
}

let currentAuthState: AuthState = {
  user: null,
  loading: true
}

const authListeners: Array<(user: AuthUser | null) => void> = []

// Convert Supabase User to our AuthUser format
function mapSupabaseUser(user: User | null): AuthUser | null {
  if (!user) return null

  const metadata = user.user_metadata || {}
  const provider = user.app_metadata?.provider || 'email'

  return {
    id: user.id,
    email: user.email,
    displayName: metadata.full_name || metadata.name || user.email?.split('@')[0] || 'Player',
    avatarUrl: metadata.avatar_url || metadata.picture,
    provider: provider === 'google' ? 'google' : 'email'
  }
}

// Notify all listeners of auth state change
function notifyListeners(user: AuthUser | null) {
  authListeners.forEach((listener) => listener(user))
}

// 리다이렉트 URL 가져오기
function getRedirectUrl(): string {
  if (Capacitor.isNativePlatform()) {
    // 네이티브 앱에서는 커스텀 URL 스킴 사용
    return `${APP_URL_SCHEME}://auth/callback`
  }
  return window.location.origin
}

// 콜백 리스너 (모달 닫기 등)
const authCallbackListeners: Array<() => void> = []

export function onAuthCallback(callback: () => void): () => void {
  authCallbackListeners.push(callback)
  return () => {
    const index = authCallbackListeners.indexOf(callback)
    if (index > -1) authCallbackListeners.splice(index, 1)
  }
}

function notifyAuthCallback() {
  authCallbackListeners.forEach((listener) => listener())
}

// Initialize auth and set up listener
export async function initAuth(): Promise<void> {
  const client = getSupabase()
  if (!client) {
    currentAuthState.loading = false
    return
  }

  // 네이티브 앱에서 딥링크 URL 처리
  if (Capacitor.isNativePlatform()) {
    const { App } = await import('@capacitor/app')
    App.addListener('appUrlOpen', async ({ url }) => {
      console.log('[Auth] appUrlOpen received:', url)
      if (url.includes('auth/callback')) {
        // URL에서 access_token과 refresh_token 추출
        const urlObj = new URL(url.replace(`${APP_URL_SCHEME}://`, 'https://dummy.com/'))
        const hashParams = new URLSearchParams(urlObj.hash.substring(1))
        const accessToken = hashParams.get('access_token')
        const refreshToken = hashParams.get('refresh_token')
        
        console.log('[Auth] Tokens found:', !!accessToken, !!refreshToken)
        
        if (accessToken && refreshToken) {
          const { error } = await client.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          })
          
          if (!error) {
            console.log('[Auth] Session set successfully')
            // 콜백 알림 (모달 닫기 등)
            notifyAuthCallback()
          } else {
            console.error('[Auth] Session set error:', error)
          }
        }
        
        // 브라우저 닫기
        try {
          await Browser.close()
        } catch (_e) {
          // 브라우저가 이미 닫혔을 수 있음
        }
      }
    })
  }

  // Get initial session
  const {
    data: { session }
  } = await client.auth.getSession()
  currentAuthState.user = mapSupabaseUser(session?.user ?? null)
  currentAuthState.loading = false

  // Listen for auth changes
  client.auth.onAuthStateChange((_event: AuthChangeEvent, session: Session | null) => {
    currentAuthState.user = mapSupabaseUser(session?.user ?? null)
    notifyListeners(currentAuthState.user)
  })
}

export function getCurrentUser(): AuthUser | null {
  return currentAuthState.user
}

export function isAuthenticated(): boolean {
  return currentAuthState.user !== null
}

// Google OAuth sign in
export async function signInWithGoogle(): Promise<void> {
  console.log('[Auth] signInWithGoogle called')
  const client = getSupabase()
  if (!client) {
    console.error('[Auth] Supabase not configured')
    throw new Error('Supabase not configured')
  }

  const redirectTo = getRedirectUrl()
  console.log('[Auth] Redirect URL:', redirectTo)
  console.log('[Auth] Is native platform:', Capacitor.isNativePlatform())

  if (Capacitor.isNativePlatform()) {
    // 네이티브 앱: 인앱 브라우저로 OAuth 진행
    console.log('[Auth] Using native OAuth flow')
    try {
      const { data, error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo,
          skipBrowserRedirect: true // URL만 받고 자동 리다이렉트 안함
        }
      })

      if (error) {
        console.error('[Auth] OAuth error:', error)
        throw error
      }
      
      console.log('[Auth] OAuth data:', data)
      
      if (data.url) {
        console.log('[Auth] Opening browser with URL:', data.url)
        // 인앱 브라우저에서 OAuth 페이지 열기
        await Browser.open({ url: data.url, windowName: '_self' })
      } else {
        console.error('[Auth] No URL returned from OAuth')
      }
    } catch (err) {
      console.error('[Auth] Native OAuth failed:', err)
      throw err
    }
  } else {
    // 웹: 기본 OAuth 플로우
    console.log('[Auth] Using web OAuth flow')
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo
      }
    })
    if (error) throw error
  }
}

// Email/Password sign up
export async function signUpWithEmail(email: string, password: string): Promise<void> {
  const client = getSupabase()
  if (!client) throw new Error('Supabase not configured')

  const { error } = await client.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: getRedirectUrl()
    }
  })

  if (error) throw error
}

// Email/Password sign in
export async function signInWithEmail(email: string, password: string): Promise<void> {
  const client = getSupabase()
  if (!client) throw new Error('Supabase not configured')

  const { error } = await client.auth.signInWithPassword({
    email,
    password
  })

  if (error) throw error
}

// Sign out
export async function signOut(): Promise<void> {
  const client = getSupabase()
  if (!client) throw new Error('Supabase not configured')

  const { error } = await client.auth.signOut()
  if (error) throw error
}

// Subscribe to auth state changes
export function onAuthStateChange(callback: (user: AuthUser | null) => void): () => void {
  authListeners.push(callback)
  // Return unsubscribe function
  return () => {
    const index = authListeners.indexOf(callback)
    if (index > -1) authListeners.splice(index, 1)
  }
}
