export function todayISO(): string {
  const d = new Date()
  return toISODate(d)
}

export function toISODate(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** 날짜 문자열(YYYY-MM-DD)을 자정 기준 로컬 Date 로 */
export function parseDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1)
}

/** 오늘 기준 남은 일수. 오늘이면 0, 지났으면 음수 */
export function daysUntil(iso: string): number {
  const target = parseDate(iso).getTime()
  const today = parseDate(todayISO()).getTime()
  return Math.round((target - today) / 86_400_000)
}

export interface DDayInfo {
  label: string
  tone: 'urgent' | 'soon' | 'upcoming' | 'closed'
}

export function ddayInfo(endDate: string): DDayInfo {
  const diff = daysUntil(endDate)
  if (diff < 0) return { label: '마감', tone: 'closed' }
  if (diff === 0) return { label: 'D-DAY', tone: 'urgent' }
  if (diff <= 3) return { label: `D-${diff}`, tone: 'urgent' }
  if (diff <= 7) return { label: `D-${diff}`, tone: 'soon' }
  return { label: `D-${diff}`, tone: 'upcoming' }
}

export function formatDate(iso?: string | null): string {
  if (!iso) return '-'
  const d = parseDate(iso)
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(
    d.getDate(),
  ).padStart(2, '0')}`
}

export function formatDateShort(iso?: string | null): string {
  if (!iso) return '-'
  const d = parseDate(iso)
  return `${d.getMonth() + 1}.${d.getDate()}`
}

export function formatPeriod(start: string, end: string): string {
  if (start === end) return formatDate(start)
  const startYear = start.slice(0, 4)
  const endYear = end.slice(0, 4)
  const left = startYear === endYear ? formatDateShort(start) : formatDate(start)
  return `${left} ~ ${formatDateShort(end)}`
}

export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime()
  const diff = Date.now() - then
  if (Number.isNaN(then)) return ''
  const mins = Math.floor(diff / 60_000)
  if (mins < 1) return '방금 전'
  if (mins < 60) return `${mins}분 전`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}시간 전`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}일 전`
  return formatDate(iso.slice(0, 10))
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function classNames(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ')
}

export function formatBytes(bytes?: number): string {
  if (!bytes) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']

export function todayLabel(): string {
  const d = new Date()
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAYS[d.getDay()]})`
}
