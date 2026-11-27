import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Role } from './types'

const TEACHER_PIN = (import.meta.env.VITE_TEACHER_PIN || '1234').trim()
const COUNCIL_PIN = (import.meta.env.VITE_COUNCIL_PIN || '2026').trim()
const STORAGE_KEY = 'gwanyang-helper:role'

interface AuthValue {
  role: Role | null
  login: (pin: string) => Role | null
  logout: () => void
  canManage: boolean
  isTeacher: boolean
  teacherPin: string
  councilPin: string
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role | null>(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(STORAGE_KEY)
      return saved === 'teacher' || saved === 'council' ? saved : null
    } catch {
      return null
    }
  })

  useEffect(() => {
    try {
      if (role) localStorage.setItem(STORAGE_KEY, role)
      else localStorage.removeItem(STORAGE_KEY)
    } catch {
      /* 저장 실패는 무시 */
    }
  }, [role])

  const login = useCallback((pin: string) => {
    const value = pin.trim()
    if (value && value === TEACHER_PIN) {
      setRole('teacher')
      return 'teacher' as Role
    }
    if (value && value === COUNCIL_PIN) {
      setRole('council')
      return 'council' as Role
    }
    return null
  }, [])

  const logout = useCallback(() => setRole(null), [])

  const value = useMemo<AuthValue>(
    () => ({
      role,
      login,
      logout,
      canManage: role !== null,
      isTeacher: role === 'teacher',
      teacherPin: TEACHER_PIN,
      councilPin: COUNCIL_PIN,
    }),
    [role, login, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth 는 AuthProvider 안에서만 사용할 수 있습니다.')
  return ctx
}

export function roleLabel(role: Role | null): string {
  if (role === 'teacher') return '선생님'
  if (role === 'council') return '학생회'
  return '학생'
}
