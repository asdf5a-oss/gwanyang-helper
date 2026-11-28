import type { Grade } from './types'
import { SUBJECTS } from './types'
import { parseDate, toISODate } from './utils'

/* ------------------------------------------------------------------ */
/* public/timetable.json (매일 GitHub Actions 가 NEIS 에서 갱신)       */
/* ------------------------------------------------------------------ */

export interface TimetableWeek {
  /** 그 주 월요일 (YYYY-MM-DD) */
  monday: string
  /** 월~금 5일 (YYYY-MM-DD) */
  days: string[]
  /** "학년-반" → [월,화,수,목,금] 각 교시 과목 배열 (빈 교시는 null) */
  classes: Record<string, (string | null)[][]>
}

export interface TimetableData {
  ok: boolean
  source: string
  school: { name: string; office: string; schoolCode: string }
  academicYear: number
  semester: string
  fetchedAt: string
  classesByGrade: Record<string, number[]>
  subjectsByGrade: Record<string, string[]>
  periodCount: number
  weeks: TimetableWeek[]
}

export interface MyClass {
  grade: Grade
  classNo: number
}

const TIMETABLE_URL = `${import.meta.env.BASE_URL}timetable.json`
const MY_CLASS_KEY = 'gwanyang-helper:my-class:v1'
const REQUEST_TIMEOUT_MS = 12000

function isTimetableData(value: unknown): value is TimetableData {
  if (typeof value !== 'object' || value === null) return false
  const weeks = (value as { weeks?: unknown }).weeks
  return Array.isArray(weeks) && weeks.length > 0
}

/** 학년·반별 시간표 + 학년별 교과목. 없으면 null (앱은 예시 교과목으로 동작) */
export async function loadTimetable(): Promise<TimetableData | null> {
  try {
    const response = await fetch(TIMETABLE_URL, {
      headers: { accept: 'application/json' },
      cache: 'no-cache',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
    if (!response.ok) return null
    const payload = (await response.json()) as unknown
    return isTimetableData(payload) ? payload : null
  } catch {
    return null
  }
}

/* ------------------------------------------------------------------ */
/* 내 학년·반                                                          */
/* ------------------------------------------------------------------ */

export const DEFAULT_MY_CLASS: MyClass = { grade: 1, classNo: 1 }

export function loadMyClass(): MyClass {
  try {
    const raw = localStorage.getItem(MY_CLASS_KEY)
    if (!raw) return DEFAULT_MY_CLASS
    const parsed = JSON.parse(raw) as Partial<MyClass>
    const grade = Number(parsed.grade)
    const classNo = Number(parsed.classNo)
    if (grade !== 1 && grade !== 2 && grade !== 3) return DEFAULT_MY_CLASS
    if (!Number.isInteger(classNo) || classNo < 1) return { grade, classNo: 1 }
    return { grade, classNo }
  } catch {
    return DEFAULT_MY_CLASS
  }
}

export function saveMyClass(myClass: MyClass): void {
  try {
    localStorage.setItem(MY_CLASS_KEY, JSON.stringify(myClass))
  } catch {
    /* 저장 공간이 없으면 기본값으로 동작합니다. */
  }
}

/** 해당 학년의 실제 교과목 (NEIS 시간표 기준, 아직 없으면 기본 목록) */
export function subjectsForGrade(data: TimetableData | null, grade: Grade): string[] {
  const list = data?.subjectsByGrade?.[String(grade)]
  return Array.isArray(list) && list.length > 0 ? list : [...SUBJECTS]
}

/** 해당 학년의 실제 반 목록 (NEIS 학급 정보, 없으면 1~4반) */
export function classNumbersOf(data: TimetableData | null, grade: Grade): number[] {
  const list = data?.classesByGrade?.[String(grade)]
  if (Array.isArray(list) && list.length > 0) return list
  return [1, 2, 3, 4]
}

/* ------------------------------------------------------------------ */
/* 교과목 이름 정리                                                     */
/* ------------------------------------------------------------------ */

/** NEIS 표기(기술·가정, 생활 중국어)와 앱 표기를 같은 교과로 묶습니다. */
const SUBJECT_ALIASES: Record<string, string> = {
  기술가정: '기술·가정',
  기술: '기술·가정',
  가정: '기술·가정',
  생활중국어: '생활 중국어',
  중국어: '생활 중국어',
  진로: '미래사회와 진로',
  진로와직업: '진로와 직업',
  한국사: '역사',
  도덕윤리: '도덕',
  과학탐구: '과학',
}

/** 비교용 키: 공백·가운뎃점·마침표를 없앤 이름 */
export function subjectKey(name: string): string {
  return name
    .replace(/[\s·ㆍ・.\-_/]/g, '')
    .trim()
}

export function canonicalSubject(name: string): string {
  const trimmed = name.trim()
  const alias = SUBJECT_ALIASES[subjectKey(trimmed)]
  return alias ?? trimmed
}

/** 두 교과목 이름이 같은 교과인지 (별칭 포함) */
export function sameSubject(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false
  return subjectKey(canonicalSubject(a)) === subjectKey(canonicalSubject(b))
}

/** 시간표에 없는 교과목이 수행평가에만 있을 때도 필터에 보이도록 합칩니다. */
export function mergeSubjects(base: string[], extra: string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []
  for (const name of [...base, ...extra]) {
    const trimmed = name.trim()
    if (!trimmed) continue
    const key = subjectKey(trimmed)
    if (seen.has(key)) continue
    seen.add(key)
    result.push(trimmed)
  }
  return result
}

/* ------------------------------------------------------------------ */
/* 주간 · 교시 계산                                                    */
/* ------------------------------------------------------------------ */

const WEEKDAY_KO = ['일', '월', '화', '수', '목', '금', '토']

/** 주 라벨: "이번 주" / "지난 주" / "다음 주" / "2주 뒤" */
export function weekRelationLabel(mondayIso: string, now = new Date()): string {
  const today = toISODate(now)
  const currentMonday = mondayOf(today)
  const diff = Math.round((parseDate(mondayIso).getTime() - parseDate(currentMonday).getTime()) / (7 * 86_400_000))
  if (diff === 0) return '이번 주'
  if (diff === -1) return '지난 주'
  if (diff === 1) return '다음 주'
  return diff > 0 ? `${diff}주 뒤` : `${Math.abs(diff)}주 전`
}

export function mondayOf(iso: string): string {
  const date = parseDate(iso)
  const day = date.getDay()
  date.setDate(date.getDate() + (day === 0 ? -6 : 1 - day))
  return toISODate(date)
}

export function formatWeekRange(mondayIso: string): string {
  const monday = parseDate(mondayIso)
  const friday = new Date(monday)
  friday.setDate(friday.getDate() + 4)
  return `${monday.getMonth() + 1}.${monday.getDate()} ~ ${friday.getMonth() + 1}.${friday.getDate()}`
}

/** 처음 열었을 때 보여 줄 주: 오늘이 든 주가 있으면 그 주, 없으면 가장 가까운 다음 주 */
export function defaultWeekIndex(data: TimetableData, today = toISODate(new Date())): number {
  const index = data.weeks.findIndex((week) => week.days[week.days.length - 1] >= today)
  return index === -1 ? data.weeks.length - 1 : index
}

export function weekContaining(data: TimetableData, iso: string): TimetableWeek | null {
  return data.weeks.find((week) => week.days.includes(iso)) ?? null
}

export function dayIndex(iso: string): number {
  const day = parseDate(iso).getDay()
  return day === 0 || day === 6 ? -1 : day - 1
}

export function weekdayLabel(iso: string): string {
  const date = parseDate(iso)
  return `${date.getMonth() + 1}/${date.getDate()}(${WEEKDAY_KO[date.getDay()]})`
}

/** 특정 날짜·반의 교시별 과목 (없으면 []) */
export function periodsOfDay(
  data: TimetableData | null,
  grade: Grade,
  classNo: number,
  iso: string,
): (string | null)[] {
  if (!data) return []
  const week = weekContaining(data, iso)
  if (!week) return []
  const index = week.days.indexOf(iso)
  if (index === -1) return []
  return week.classes[`${grade}-${classNo}`]?.[index] ?? []
}

export interface PeriodMatch {
  period: number
  subject: string
}

/** 해당 날짜 수업 중 수행평가 과목과 같은 교시들 */
export function periodsMatchingSubject(
  data: TimetableData | null,
  grade: Grade,
  classNo: number,
  iso: string,
  subject: string,
): PeriodMatch[] {
  return periodsOfDay(data, grade, classNo, iso)
    .map((name, index) => ({ period: index + 1, subject: name }))
    .filter((cell): cell is PeriodMatch => Boolean(cell.subject) && sameSubject(cell.subject, subject))
}

export function hasTimetableFor(data: TimetableData | null, iso: string): boolean {
  return Boolean(data && weekContaining(data, iso))
}

export { WEEKDAY_KO }
