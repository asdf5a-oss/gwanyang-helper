import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { saveMyClass } from './timetable'
import type { Grade, Role } from './types'

/* ------------------------------------------------------------------ */
/* 데모 PIN — 실제 학교에서는 .env 의 VITE_*_PIN 으로 바꿔 주세요.     */
/* ------------------------------------------------------------------ */

const TEACHER_PIN = (import.meta.env.VITE_TEACHER_PIN || '1234').trim()
const COUNCIL_PIN = (import.meta.env.VITE_COUNCIL_PIN || '2026').trim()
const ADMIN_PIN = (import.meta.env.VITE_ADMIN_PIN || '9999').trim()

const ROLE_KEY = 'gwanyang-helper:role:v2'
const STUDENT_KEY = 'gwanyang-helper:student:v2'
const COUNCIL_MEMBERS_KEY = 'gwanyang-helper:council-members:v1'
const KNOWN_STUDENTS_KEY = 'gwanyang-helper:known-students:v1'
const INTRO_KEY = 'gwanyang-helper:login-intro:v1'

const ROLES: Role[] = ['student', 'council', 'teacher', 'admin']

export interface StudentProfile {
  name: string
  grade: Grade
  classNo: number
}

export interface CouncilMember extends StudentProfile {
  source: 'demo' | 'login'
  addedAt: string
}

/** 관리자 화면에 기본으로 보이는 데모 학생 — 토글로 학생회 임원 지정·해제 */
export const DEMO_STUDENTS: StudentProfile[] = [
  { name: '김관양', grade: 2, classNo: 3 },
  { name: '이서연', grade: 1, classNo: 1 },
  { name: '박하준', grade: 3, classNo: 2 },
  { name: '최유진', grade: 2, classNo: 1 },
]

/* ---------------------------- 저장 유틸 ---------------------------- */

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* 저장 공간이 없으면 이번 세션만 유지합니다. */
  }
}

function isGrade(value: unknown): value is Grade {
  return value === 1 || value === 2 || value === 3
}

function toProfile(value: unknown): StudentProfile | null {
  if (typeof value !== 'object' || value === null) return null
  const row = value as Partial<StudentProfile>
  const name = `${row.name ?? ''}`.trim()
  const classNo = Number(row.classNo)
  if (!name || !isGrade(Number(row.grade)) || !Number.isInteger(classNo) || classNo < 1) return null
  return { name, grade: Number(row.grade) as Grade, classNo }
}

function loadSession(): { role: Role | null; student: StudentProfile | null } {
  try {
    const savedRole = localStorage.getItem(ROLE_KEY)
    if (!ROLES.includes(savedRole as Role)) return { role: null, student: null }
    const student = toProfile(readJson<unknown>(STUDENT_KEY, null))
    if (savedRole === 'student' && !student) return { role: null, student: null }
    return { role: savedRole as Role, student }
  } catch {
    return { role: null, student: null }
  }
}

function loadCouncilMembers(): CouncilMember[] {
  const rows = readJson<unknown>(COUNCIL_MEMBERS_KEY, [])
  if (!Array.isArray(rows)) return []
  return rows
    .map((row) => {
      const profile = toProfile(row)
      if (!profile) return null
      const record = row as Partial<CouncilMember>
      return {
        ...profile,
        source: record.source === 'login' ? 'login' : 'demo',
        addedAt: typeof record.addedAt === 'string' ? record.addedAt : new Date().toISOString(),
      } satisfies CouncilMember
    })
    .filter((row): row is CouncilMember => row !== null)
}

function loadKnownStudents(): StudentProfile[] {
  const rows = readJson<unknown>(KNOWN_STUDENTS_KEY, [])
  if (!Array.isArray(rows)) return []
  return rows
    .map((row) => toProfile(row))
    .filter((row): row is StudentProfile => row !== null)
}

const sameName = (a: string, b: string) => a.trim() === b.trim()

/* ---------------------------- Context ------------------------------ */

interface AuthValue {
  role: Role | null
  /** 학생·학생회(학생회 임원)로 로그인했을 때의 학년·반 */
  student: StudentProfile | null
  isStudent: boolean
  hasProfile: boolean
  /** 선생님 + 관리자 — 수행평가 전체 관리 */
  isTeacher: boolean
  isAdmin: boolean
  /** 학생회 · 선생님 · 관리자 — 공지·분실물·건의함 관리 */
  canManage: boolean
  canManageAssessments: boolean
  /** 로그인 모달 열림 상태 — 사이드바·상단 버튼 어디서든 호출 */
  loginOpen: boolean
  openLogin: () => void
  closeLogin: () => void
  loginWithPin: (pin: string) => Role | null
  loginStudent: (name: string, grade: Grade, classNo: number) => Role
  updateStudent: (patch: Partial<StudentProfile>) => void
  logout: () => void
  councilMembers: CouncilMember[]
  knownStudents: StudentProfile[]
  isCouncilName: (name: string) => boolean
  toggleCouncilMember: (profile: StudentProfile) => void
  teacherPin: string
  councilPin: string
  adminPin: string
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [role, setRole] = useState<Role | null>(() => loadSession().role)
  const [student, setStudent] = useState<StudentProfile | null>(() => loadSession().student)
  const [councilMembers, setCouncilMembers] = useState<CouncilMember[]>(loadCouncilMembers)
  const [knownStudents, setKnownStudents] = useState<StudentProfile[]>(loadKnownStudents)
  const [loginOpen, setLoginOpen] = useState(false)

  /* 로그인 상태·프로필 저장 */
  useEffect(() => {
    try {
      if (role) localStorage.setItem(ROLE_KEY, role)
      else localStorage.removeItem(ROLE_KEY)
      if (student) writeJson(STUDENT_KEY, student)
      else localStorage.removeItem(STUDENT_KEY)
    } catch {
      /* 저장 실패는 무시 */
    }
  }, [role, student])

  useEffect(() => {
    writeJson(KNOWN_STUDENTS_KEY, knownStudents)
  }, [knownStudents])

  useEffect(() => {
    writeJson(COUNCIL_MEMBERS_KEY, councilMembers)
  }, [councilMembers])

  /* 첫 접속(미로그인)에는 역할 로그인 화면을 한 번 띄웁니다. */
  useEffect(() => {
    let seen = true
    try {
      seen = localStorage.getItem(INTRO_KEY) === '1'
    } catch {
      seen = true
    }
    if (!seen) setLoginOpen(true)
  }, [])

  const openLogin = useCallback(() => setLoginOpen(true), [])

  const closeLogin = useCallback(() => {
    setLoginOpen(false)
    try {
      localStorage.setItem(INTRO_KEY, '1')
    } catch {
      /* 무시 */
    }
  }, [])

  const isCouncilName = useCallback(
    (name: string) => councilMembers.some((member) => sameName(member.name, name)),
    [councilMembers],
  )

  const rememberStudent = useCallback((profile: StudentProfile) => {
    setKnownStudents((prev) =>
      prev.some(
        (row) =>
          sameName(row.name, profile.name) &&
          row.grade === profile.grade &&
          row.classNo === profile.classNo,
      )
        ? prev
        : [...prev, profile],
    )
  }, [])

  const loginStudent = useCallback(
    (name: string, grade: Grade, classNo: number): Role => {
      const profile: StudentProfile = { name: name.trim(), grade, classNo }
      const nextRole: Role = isCouncilName(profile.name) ? 'council' : 'student'
      setStudent(profile)
      setRole(nextRole)
      saveMyClass({ grade, classNo })
      rememberStudent(profile)
      return nextRole
    },
    [isCouncilName, rememberStudent],
  )

  const updateStudent = useCallback(
    (patch: Partial<StudentProfile>) => {
      if (!student) return
      const next: StudentProfile = { ...student, ...patch }
      setStudent(next)
      saveMyClass({ grade: next.grade, classNo: next.classNo })
      rememberStudent(next)
      setRole(isCouncilName(next.name) ? 'council' : 'student')
    },
    [student, isCouncilName, rememberStudent],
  )

  /* 관리자가 임원으로 지정/해제하면, 로그인 중인 학생도 바로 권한이 바뀝니다. */
  useEffect(() => {
    if (!student) return
    setRole((prev) => {
      if (prev !== 'student' && prev !== 'council') return prev
      return isCouncilName(student.name) ? 'council' : 'student'
    })
  }, [student, isCouncilName])

  const loginWithPin = useCallback((input: string): Role | null => {
    const pin = input.trim()
    if (!pin) return null
    const next: Role | null =
      pin === ADMIN_PIN
        ? 'admin'
        : pin === TEACHER_PIN
          ? 'teacher'
          : pin === COUNCIL_PIN
            ? 'council'
            : null
    if (!next) return null
    setStudent(null)
    setRole(next)
    return next
  }, [])

  const logout = useCallback(() => {
    setRole(null)
    setStudent(null)
  }, [])

  const toggleCouncilMember = useCallback((profile: StudentProfile) => {
    setCouncilMembers((prev) => {
      const exists = prev.find((member) => sameName(member.name, profile.name))
      if (exists) return prev.filter((member) => member !== exists)
      const member: CouncilMember = {
        ...profile,
        source: DEMO_STUDENTS.some((row) => sameName(row.name, profile.name)) ? 'demo' : 'login',
        addedAt: new Date().toISOString(),
      }
      return [...prev, member]
    })
  }, [])

  const value = useMemo<AuthValue>(
    () => ({
      role,
      student,
      isStudent: role === 'student',
      hasProfile: student !== null,
      isTeacher: role === 'teacher' || role === 'admin',
      isAdmin: role === 'admin',
      canManage: role === 'council' || role === 'teacher' || role === 'admin',
      canManageAssessments: role === 'teacher' || role === 'admin',
      loginOpen,
      openLogin,
      closeLogin,
      loginWithPin,
      loginStudent,
      updateStudent,
      logout,
      councilMembers,
      knownStudents,
      isCouncilName,
      toggleCouncilMember,
      teacherPin: TEACHER_PIN,
      councilPin: COUNCIL_PIN,
      adminPin: ADMIN_PIN,
    }),
    [
      role,
      student,
      loginOpen,
      openLogin,
      closeLogin,
      loginWithPin,
      loginStudent,
      updateStudent,
      logout,
      councilMembers,
      knownStudents,
      isCouncilName,
      toggleCouncilMember,
    ],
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
  if (role === 'admin') return '관리자'
  if (role === 'student') return '학생'
  return '게스트'
}

export function roleEmoji(role: Role | null): string {
  if (role === 'teacher') return '👩‍🏫'
  if (role === 'council') return '📣'
  if (role === 'admin') return '🛡️'
  if (role === 'student') return '🎒'
  return '🔑'
}
