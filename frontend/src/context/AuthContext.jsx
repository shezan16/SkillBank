import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { authApi, tokenStore } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(Boolean(tokenStore.get()))

  const refresh = useCallback(async () => {
    if (!tokenStore.get()) {
      setUser(null)
      return null
    }
    try {
      const { data } = await authApi.me()
      setUser(data)
      return data
    } catch {
      tokenStore.clear()
      setUser(null)
      return null
    }
  }, [])

  useEffect(() => {
    let active = true
    if (!tokenStore.get()) {
      setLoading(false)
      return undefined
    }
    refresh().finally(() => {
      if (active) setLoading(false)
    })
    return () => {
      active = false
    }
  }, [refresh])

  useEffect(() => {
    const handler = () => setUser(null)
    window.addEventListener('skillbank:unauthorized', handler)
    return () => window.removeEventListener('skillbank:unauthorized', handler)
  }, [])

  const login = useCallback(async (credentials) => {
    const { data } = await authApi.login(credentials)
    tokenStore.set(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const register = useCallback(async (payload) => {
    const { data } = await authApi.register(payload)
    tokenStore.set(data.token)
    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch {
      // Tokens are stateless; ignoring the network error is safe.
    }
    tokenStore.clear()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      setUser,
      loading,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'ADMIN',
      isVerified: user?.status === 'VERIFIED' || user?.role === 'ADMIN',
      login,
      register,
      logout,
      refresh,
    }),
    [user, loading, login, register, logout, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
