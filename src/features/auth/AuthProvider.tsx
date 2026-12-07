import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import axios from 'axios'
import { apiClient, bindApiSession } from '@/shared/api/client'
import { accountSchema, AuthContext, loginResponseSchema, type Account, type Credentials } from './auth'

const storageKey = 'mindful-session'

function readToken() {
  try {
    return sessionStorage.getItem(storageKey)
  } catch {
    return null
  }
}

function storeToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(storageKey, token)
    else sessionStorage.removeItem(storageKey)
  } catch {
    // In-memory sessions still work when storage is unavailable.
  }
}

function expiration(token: string) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    const { exp } = JSON.parse(atob(payload))
    return typeof exp === 'number' && Number.isFinite(exp) ? exp * 1000 : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [token, setToken] = useState(readToken)
  const tokenRef = useRef(token)
  const revision = useRef(0)
  const [account, setAccount] = useState<Account | null>(null)
  const [status, setStatus] = useState<'checking' | 'offline' | 'ready'>(token ? 'checking' : 'ready')
  const [expired, setExpired] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [restoring, setRestoring] = useState(Boolean(token))

  const updateSession = useCallback((next: string | null, user: Account | null, ended = false) => {
    revision.current += 1
    tokenRef.current = next
    storeToken(next)
    void queryClient.cancelQueries()
    queryClient.clear()
    setToken(next)
    setAccount(user)
    setRestoring(false)
    setStatus('ready')
    setExpired(ended)
  }, [queryClient])

  useEffect(() => bindApiSession(() => tokenRef.current, () => revision.current, () => updateSession(null, null, true)), [updateSession])

  useEffect(() => {
    if (!token || !restoring) return
    const controller = new AbortController()
    const current = revision.current
    apiClient.get('/users/me', { signal: controller.signal }).then(({ data }) => {
      if (controller.signal.aborted || revision.current !== current) return
      setAccount(accountSchema.parse(data))
      setStatus('ready')
      setRestoring(false)
    }).catch((error: unknown) => {
      if (controller.signal.aborted || revision.current !== current) return
      if (axios.isAxiosError(error) && error.response?.status === 401) updateSession(null, null, true)
      else setStatus('offline')
    })
    return () => controller.abort()
  }, [attempt, restoring, token, updateSession])

  useEffect(() => {
    if (!token) return
    const expires = expiration(token)
    if (expires === null) return
    const timer = window.setTimeout(() => {
      if (tokenRef.current === token) updateSession(null, null, true)
    }, Math.max(0, expires - Date.now()))
    return () => window.clearTimeout(timer)
  }, [token, updateSession])

  async function signIn(credentials: Credentials) {
    const current = ++revision.current
    const { data } = await apiClient.post('/auth/login', credentials)
    const session = loginResponseSchema.parse(data)
    if (revision.current !== current) throw new Error('Session changed')
    if (session.user.role === 'ADMIN') updateSession(null, null)
    else updateSession(session.token, session.user)
    return session.user
  }

  return (
    <AuthContext.Provider value={{
      account,
      sessionToken: account ? token : null,
      expired,
      status,
      signIn,
      signOut: () => updateSession(null, null),
      retry: () => {
        setStatus('checking')
        setAttempt((value) => value + 1)
      },
    }}>
      {children}
    </AuthContext.Provider>
  )
}
