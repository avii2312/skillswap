'use client'

import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react'
import { User } from './api'

interface AuthState {
  user: User | null
  accessToken: string | null
  loading: boolean
}

interface AuthContextType extends AuthState {
  login: (accessToken: string, user: User) => void
  logout: () => Promise<void>
  updateUser: (user: User) => void
  termsAccepted: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    accessToken: null,
    loading: true,
  })

  // Restore session from localStorage on mount
  useEffect(() => {
    const accessToken = localStorage.getItem('accessToken')
    const savedUser = localStorage.getItem('user')

    let parsedUser = null
    if (savedUser && savedUser !== 'undefined' && savedUser !== 'null') {
      try {
        parsedUser = JSON.parse(savedUser)
      } catch {
        // Corrupted data — ignore
      }
    }

    if (accessToken && parsedUser) {
      setState({
        user: parsedUser,
        accessToken,
        loading: false,
      })
      // Verify token is still valid
      fetchCurrentUser(accessToken)
    } else {
      // Clean up stale/corrupted entries
      localStorage.removeItem('accessToken')
      localStorage.removeItem('user')
      setState(prev => ({ ...prev, loading: false }))
    }
  }, [])

  const fetchCurrentUser = async (token: string) => {
    try {
      let res = await fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${token}` },
        credentials: 'include',
      })

      // Token expired — try refresh (cookie-based)
      if (res.status === 401) {
        const refreshRes = await fetch(`${API_BASE}/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        })

        if (refreshRes.ok) {
          const data = await refreshRes.json()
          localStorage.setItem('accessToken', data.accessToken)

          res = await fetch(`${API_BASE}/auth/me`, {
            headers: { Authorization: `Bearer ${data.accessToken}` },
            credentials: 'include',
          })

          if (res.ok) {
            const userData = await res.json()
            localStorage.setItem('user', JSON.stringify(userData.user))
            setState({
              user: userData.user,
              accessToken: data.accessToken,
              loading: false,
            })
            return
          }
        }

        clearSession()
        return
      }

      if (res.ok) {
        const data = await res.json()
        localStorage.setItem('user', JSON.stringify(data.user))
        setState(prev => ({ ...prev, user: data.user, loading: false }))
      } else {
        clearSession()
      }
    } catch {
      // Network error — keep existing session
      setState(prev => ({ ...prev, loading: false }))
    }
  }

  const clearSession = () => {
    localStorage.removeItem('accessToken')
    localStorage.removeItem('user')
    setState({ user: null, accessToken: null, loading: false })
  }

  const login = useCallback((accessToken: string, user: User) => {
    localStorage.setItem('accessToken', accessToken)
    localStorage.setItem('user', JSON.stringify(user))
    setState({ user, accessToken, loading: false })
  }, [])

  const logout = useCallback(async () => {
    const token = localStorage.getItem('accessToken')
    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
      })
    } catch {
      // Ignore logout errors
    }
    clearSession()
  }, [])

  const updateUser = useCallback((user: User) => {
    localStorage.setItem('user', JSON.stringify(user))
    setState(prev => ({ ...prev, user }))
  }, [])

  const termsAccepted = !!state.user?.acceptedTermsAt

  return (
    <AuthContext.Provider value={{ ...state, login, logout, updateUser, termsAccepted }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
