import { daysUntil, parseDate, todayISO, WEEKDAYS } from './utils'

/* ------------------------------------------------------------------ */
/* public/schedule.json                                                */
/*  매일 GitHub Actions 가 두 곳에서 받아 갱신합니다.                   */
/*   · NEIS 학사일정(SchoolSchedule) — 방학·개학식·종업식·졸업식·공휴일  */
/*   · 관양중 홈페이지 가정통신문 — 정기시험·수행평가 안내              */
/* ------------------------------------------------------------------ */

export type ScheduleCategory = 'vacation' | 'ceremony' | 'holiday' | 'exam' | 'event'

export interface ScheduleEvent {
  /** 시작일 (YYYY-MM-DD) */
  date: string
  /** 마지막 날 (하루짜리면 date 와 같음) */
  endDate: string
  /** 이어진 날 수 */
  days: number
  name: string
  category: ScheduleCategory
  detail?: string
  /** 해당 학년 (빈 배열이면 전학년) */
  grades: number[]
}

export interface ScheduleNotice {
  /** 게시글 번호 (예: 724) */
  no: number
  title: string
  /** 등록일 (YYYY-MM-DD) */
  postedAt: string | null
  nttSn: string
  /** 원문 바로가기 */
  url: string
  kind: 'exam' | 'assessment'
  kindLabel: string
  grades: number[]
  listUrl?: string
}

export interface ScheduleData {
  ok: boolean
  source: { events: string; notices: string }
  school?: { name: string; office: string; schoolCode: string }
  from: string
  to: string
  fetchedAt: string
  events: ScheduleEvent[]
  notices: ScheduleNotice[]
  warnings?: string[]
}

const SCHEDULE_URL = `${import.meta.env.BASE_URL}schedule.json`
const REQUEST_TIMEOUT_MS = 12000

function isScheduleEvent(value: unknown): value is ScheduleEvent {
  if (typeof value !== 'object' || value === null) return false
  const event = value as Partial<ScheduleEvent>
  return typeof event.date === 'string' && typeof event.name === 'string'
}

function isScheduleNotice(value: unknown): value is ScheduleNotice {
  if (typeof value !== 'object' || value === null) return false
  const notice = value as Partial<ScheduleNotice>
  return typeof notice.title === 'string' && typeof notice.url === 'string'
}

function isScheduleData(value: unknown): value is ScheduleData {
  if (typeof value !== 'object' || value === null) return false
  const data = value as Partial<ScheduleData>
  return (
    (Array.isArray(data.events) && data.events.some(isScheduleEvent)) ||
    (Array.isArray(data.notices) && data.notices.some(isScheduleNotice))
  )
}

/** 학사일정·가정통신문. 아직 파일이 없으면 null */
export async function loadSchedule(): Promise<ScheduleData | null> {
  try {
    const response = await fetch(SCHEDULE_URL, {
      headers: { accept: 'application/json' },
      cache: 'no-cache',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
    if (!response.ok) return null
    const payload = (await response.json()) as unknown
    if (!isScheduleData(payload)) return null
    const data = payload as ScheduleData
    return {
      ...data,
      source: data.source ?? { events: 'cache', notices: 'cache' },
      from: typeof data.from === 'string' ? data.from : '',
      to: typeof data.to === 'string' ? data.to : '',
      fetchedAt: typeof data.fetchedAt === 'string' ? data.fetchedAt : new Date().toISOString(),
      events: Array.isArray(data.events) ? data.events.filter(isScheduleEvent) : [],
      notices: Array.isArray(data.notices) ? data.notices.filter(isScheduleNotice) : [],
    }
  } catch {
    return null
  }
}

/* ------------------------------------------------------------------ */
/* 분류별 표시값                                                       */
/* ------------------------------------------------------------------ */

export interface CategoryStyle {
  emoji: string
  label: string
  /** 배지 색 */
  badge: string
}

const CATEGORY_STYLES: Record<ScheduleCategory, CategoryStyle> = {
  vacation: { emoji: '🏖️', label: '방학', badge: 'bg-mint-100 text-forest-700' },
  ceremony: { emoji: '🎓', label: '행사', badge: 'bg-ginkgo-100 text-ginkgo-700' },
  holiday: { emoji: '🌙', label: '휴일', badge: 'bg-slate-100 text-slate-600' },
  exam: { emoji: '📝', label: '시험', badge: 'bg-rose-100 text-rose-700' },
  event: { emoji: '📌', label: '학교행사', badge: 'bg-slate-100 text-slate-600' },
}

export function categoryStyle(category: ScheduleCategory): CategoryStyle {
  return CATEGORY_STYLES[category] ?? CATEGORY_STYLES.event
}

/** 학년 필터 — 빈 배열(전학년)이면 모두에게 보입니다. */
export function matchesGrade(grades: number[] | undefined, grade: number | null): boolean {
  if (grade === null) return true
  if (!Array.isArray(grades) || grades.length === 0) return true
  return grades.includes(grade)
}

/** 다가오는 학사일정 (오늘이 끝난 일정은 뺍니다) — 가까운 순 */
export function upcomingEvents(
  data: ScheduleData | null,
  today: string,
  grade: number | null = null,
): ScheduleEvent[] {
  if (!data) return []
  return data.events
    .filter((event) => event.endDate >= today)
    .filter((event) => matchesGrade(event.grades, grade))
    .sort((a, b) => a.date.localeCompare(b.date))
}

/** 방금 지난 학사일정 — 화면 아래에 참고로 보여 줍니다. */
export function recentEvents(
  data: ScheduleData | null,
  today: string,
  grade: number | null = null,
  limit = 3,
): ScheduleEvent[] {
  if (!data) return []
  return data.events
    .filter((event) => event.endDate < today)
    .filter((event) => matchesGrade(event.grades, grade))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, limit)
}

/** 정기시험·수행평가 가정통신문 — 최근 등록 순 */
export function examNotices(
  data: ScheduleData | null,
  grade: number | null = null,
): ScheduleNotice[] {
  if (!data) return []
  return data.notices
    .filter((notice) => matchesGrade(notice.grades, grade))
    .slice()
    .sort(
      (a, b) => (b.postedAt ?? '').localeCompare(a.postedAt ?? '') || b.no - a.no,
    )
}

/* ------------------------------------------------------------------ */
/* 표시용 포맷                                                         */
/* ------------------------------------------------------------------ */

export function monthDay(iso: string): string {
  const date = parseDate(iso)
  return `${date.getMonth() + 1}/${date.getDate()}`
}

/** 서버 시각(UTC ISO)을 한국 날짜(YYYY-MM-DD)로 */
export function kstDateOf(timestamp: string): string {
  const date = new Date(timestamp)
  if (Number.isNaN(date.getTime())) return timestamp.slice(0, 10)
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
  return parts
}

export function weekdayOf(iso: string): string {
  return WEEKDAYS[parseDate(iso).getDay()]
}

/** 예) 12/25(금) · 1/9(토)~2/28(일) · 51일 */
export function eventPeriodLabel(event: ScheduleEvent): string {
  const start = `${monthDay(event.date)}(${weekdayOf(event.date)})`
  if (event.days <= 1) return start
  return `${start} ~ ${monthDay(event.endDate)}(${weekdayOf(event.endDate)}) · ${event.days}일`
}

/** 예) 1·2학년 / 3학년 / 전학년 */
export function gradesLabel(grades: number[] | undefined): string {
  if (!Array.isArray(grades) || grades.length === 0) return '전학년'
  return `${grades.join('·')}학년`
}

export type DdayTone = 'today' | 'soon' | 'upcoming' | 'past'

export function eventDday(event: ScheduleEvent): { label: string; tone: DdayTone } {
  const today = todayISO()
  if (event.date <= today && event.endDate >= today && event.date !== event.endDate) {
    return { label: '진행 중', tone: 'today' }
  }
  const diff = daysUntil(event.date)
  if (diff < 0) return { label: '지남', tone: 'past' }
  if (diff === 0) return { label: '오늘', tone: 'today' }
  if (diff <= 7) return { label: `D-${diff}`, tone: 'soon' }
  return { label: `D-${diff}`, tone: 'upcoming' }
}
