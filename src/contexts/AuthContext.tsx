import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { api, json, type User } from '../api/client'

const AuthContext = createContext<{
  user: User | null
  loading: boolean
  signIn: (email: string, password: string, remember: boolean) => Promise<void>
  signOut: () => Promise<void>
} | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const queries = useQueryClient()

  useEffect(() => {
    let active = true
    const expire = () => { setUser(null); queries.clear() }
    window.addEventListener('m3:expired', expire)
    api<User>('/auth/me').then((user) => { if (active) setUser(user) }).catch(() => undefined)
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false; window.removeEventListener('m3:expired', expire) }
  }, [queries])

  async function signIn(email: string, password: string, remember: boolean) {
    const authenticated = await api<User>('/auth/login', json('POST', { email, password, remember }))
    queries.clear()
    setUser(authenticated)
  }

  async function signOut() {
    await api('/auth/logout', json('POST'))
    queries.clear()
    setUser(null)
  }

  return <AuthContext.Provider value={{ user, loading, signIn, signOut }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('AuthProvider es requerido')
  return auth
}
