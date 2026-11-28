import { daysUntil, parseDate } from './utils'

/* ------------------------------------------------------------------ */
/* 수행평가 D-Day 알림 설정                                            */
/* ------------------------------------------------------------------ */

export type NotifySlot = 'd3' | 'd1' | 'day'

export interface NotifySettings {
  enabled: boolean
  slots: Record<NotifySlot, boolean>
}

export const DEFAULT_NOTIFY_SETTINGS: NotifySettings = {
  enabled: false,
  slots: { d3: true, d1: true, day: true },
}

const SETTINGS_KEY = 'gwanyang-helper:notify-settings:v1'
const SENT_KEY = 'gwanyang-helper:notify-sent:v1'
const ICON_URL = `${import.meta.env.BASE_URL}icons/icon-192.png`
const BADGE_URL = `${import.meta.env.BASE_URL}icons/icon-maskable-512.png`

export function notifySupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window
}

export function notifyPermission(): NotificationPermission | 'unsupported' {
  if (!notifySupported()) return 'unsupported'
  return Notification.permission
}

export function loadNotifySettings(): NotifySettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (!raw) return DEFAULT_NOTIFY_SETTINGS
    const parsed = JSON.parse(raw) as Partial<NotifySettings>
    const slots = (parsed.slots ?? {}) as Partial<Record<NotifySlot, boolean>>
    return {
      enabled: Boolean(parsed.enabled),
      slots: {
        d3: slots.d3 ?? true,
        d1: slots.d1 ?? true,
        day: slots.day ?? true,
      },
    }
  } catch {
    return DEFAULT_NOTIFY_SETTINGS
  }
}

export function saveNotifySettings(settings: NotifySettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    /* 저장할 수 없으면 이번 세션에서만 동작합니다. */
  }
}

export function slotForDiff(diff: number): NotifySlot | null {
  if (diff === 0) return 'day'
  if (diff === 1) return 'd1'
  if (diff === 3) return 'd3'
  return null
}

export function slotLabel(slot: NotifySlot): string {
  if (slot === 'day') return '당일'
  return `D-${slot === 'd3' ? 3 : 1}`
}

/* ------------------------------------------------------------------ */
/* 알림 표시                                                           */
/* ------------------------------------------------------------------ */

interface PresentOptions {
  body: string
  tag: string
  data?: Record<string, unknown>
  requireInteraction?: boolean
}

/** 서비스워커 알림 → (없으면) 페이지 Notification 폴백 */
async function present(title: string, options: PresentOptions): Promise<boolean> {
  const payload: NotificationOptions = {
    body: options.body,
    icon: ICON_URL,
    badge: BADGE_URL,
    tag: options.tag,
    data: options.data ?? {},
  }
  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.getRegistration()
      if (registration) {
        await registration.showNotification(title, payload)
        return true
      }
    } catch {
      /* 서비스워커 알림이 막혔으면 아래 폴백을 씁니다. */
    }
  }
  try {
    // eslint-disable-next-line no-new
    new Notification(title, payload)
    return true
  } catch {
    return false
  }
}

/** 권한 요청. 허용되면 테스트 알림을 한 번 띄웁니다. */
export async function requestNotifyPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!notifySupported()) return 'unsupported'
  if (Notification.permission === 'granted') {
    await showTestNotification()
    return 'granted'
  }
  if (Notification.permission === 'denied') return 'denied'
  const permission = await Notification.requestPermission()
  if (permission === 'granted') await showTestNotification()
  return permission
}

export async function showTestNotification(): Promise<boolean> {
  if (notifyPermission() !== 'granted') return false
  return present('🔔 수행평가 알림이 켜졌어요', {
    body: 'D-3 · D-1 · 당일 아침에 우리 반 시간표와 함께 알려 드릴게요.',
    tag: 'gwanyang-helper:test',
  })
}

/* ------------------------------------------------------------------ */
/* 중복 없이 D-Day 알림 보내기                                          */
/* ------------------------------------------------------------------ */

export interface DdayCandidate {
  /** 중복 확인용 고유 id */
  id: string
  title: string
  subject: string
  /** 실시일(마감일) YYYY-MM-DD */
  date: string
  /** 그 날 우리 반 수업 교시 (없으면 빈 배열) */
  periods: number[]
}

function readSent(): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(SENT_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, string[]>) : {}
  } catch {
    return {}
  }
}

function writeSent(map: Record<string, string[]>): void {
  try {
    // 최근 14일만 남깁니다.
    const cutoff = new Date()
    cutoff.setDate(cutoff.getDate() - 14)
    const trimmed: Record<string, string[]> = {}
    for (const [day, ids] of Object.entries(map)) {
      if (parseDate(day).getTime() >= cutoff.setHours(0, 0, 0, 0)) trimmed[day] = ids
    }
    localStorage.setItem(SENT_KEY, JSON.stringify(trimmed))
  } catch {
    /* 저장에 실패해도 알림 자체는 보냅니다. */
  }
}

export function wasSentToday(candidateId: string, today: string): boolean {
  return (readSent()[today] ?? []).includes(candidateId)
}

function markSent(candidateId: string, today: string): void {
  const map = readSent()
  const list = new Set(map[today] ?? [])
  list.add(candidateId)
  map[today] = Array.from(list)
  writeSent(map)
}

export function periodText(periods: number[]): string {
  if (periods.length === 0) return ''
  return `${periods.join('·')}교시`
}

/** 오늘 보낼 알림 후보 (설정·권한·중복 확인) */
export function dueCandidates(
  candidates: DdayCandidate[],
  settings: NotifySettings,
  today: string,
): DdayCandidate[] {
  if (!settings.enabled || notifyPermission() !== 'granted') return []
  return candidates.filter((candidate) => {
    const diff = daysUntil(candidate.date)
    const slot = slotForDiff(diff)
    if (!slot || !settings.slots[slot]) return false
    if (wasSentToday(candidate.id, today)) return false
    // 그 날 우리 반 수업이 있는 과목만 (주말·다른 반 과목 제외)
    if (candidate.periods.length === 0) return false
    return true
  })
}

/** 앱 실행·포그라운드 시 한 번 호출 — 해당되는 알림을 띄우고 보낸 기록을 남깁니다. */
export async function runDdayNotifications(
  candidates: DdayCandidate[],
  settings: NotifySettings,
  myClassLabel: string,
  today: string,
): Promise<number> {
  const due = dueCandidates(candidates, settings, today)
  let sent = 0
  for (const candidate of due) {
    const diff = daysUntil(candidate.date)
    const when = diff === 0 ? '오늘' : diff === 1 ? '내일' : `${diff}일 뒤`
    const title =
      diff === 0 ? `🔔 오늘 수행평가 · ${candidate.subject}` : `🔔 ${when} 수행평가 · ${candidate.subject}`
    const ok = await present(title, {
      body: `${candidate.title}\n${myClassLabel} 시간표: ${periodText(candidate.periods)} ${candidate.subject}`.trim(),
      tag: `gwanyang-helper:assessment:${candidate.id}:${diff}`,
      data: { url: `${import.meta.env.BASE_URL}#/assessments` },
    })
    if (ok) {
      markSent(candidate.id, today)
      sent += 1
    }
  }
  return sent
}

/* ------------------------------------------------------------------ */
/* 폰 캘린더(.ics) — 앱이 꺼져 있어도 확실히 울리는 알림                 */
/* ------------------------------------------------------------------ */

export interface IcsSource {
  id: string
  title: string
  subject: string
  content: string
  /** 실시일(마감일) */
  endDate: string
  grade: number
  teacher?: string
  periods: number[]
  className: string
}

const ALARM_HOUR = 7
const ALARM_MINUTE = 30

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function icsStamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  )
}

/** .ics 안에서 쉼표·세미콜론·줄바꿈만 정리합니다. */
function escapeText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

/** 전날 날짜 (전날 저녁 알림 문구용) */
function dayBefore(iso: string): string {
  const date = parseDate(iso)
  date.setDate(date.getDate() - 1)
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/**
 * 수행평가 하나를 폰 기본 캘린더에 넣을 .ics 로 만듭니다.
 * - 전날 20:00 준비 알림
 * - 당일 07:30 알림
 */
export function buildAssessmentICS(source: IcsSource): string {
  const uid = `gwanyang-assessment-${source.id}@gwanyang-helper`
  const stamp = icsStamp(new Date())
  const start = `${source.endDate.replace(/-/g, '')}T${pad(ALARM_HOUR)}${pad(ALARM_MINUTE)}00`
  const end = `${source.endDate.replace(/-/g, '')}T${pad(ALARM_HOUR + 1)}${pad(ALARM_MINUTE)}00`
  const periodInfo =
    source.periods.length > 0 ? `${source.periods.join('·')}교시 ${source.subject}` : '시간표에 수업 없음'
  const description = [
    `[${source.grade}학년 ${source.className}] ${periodInfo}`,
    source.teacher ? `담당: ${source.teacher}` : '',
    '',
    source.content,
    '',
    '관양중학교 스마트 학교생활 도우미에서 만든 일정입니다.',
  ]
    .filter((line) => line !== undefined)
    .join('\n')
  const summary = `[수행평가] ${source.subject} · ${source.title}`
  const prepDay = dayBefore(source.endDate)
  const prepNote = `${prepDay.slice(5).replace('-', '/')} 저녁 · 내일 수행평가! ${source.subject} 준비물을 챙겨 두세요.`
  const dayNote = `오늘 수행평가! ${source.subject} · ${periodInfo}`

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Gwanyang Middle School//Smart Helper//KO',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VTIMEZONE',
    'TZID:Asia/Seoul',
    'BEGIN:STANDARD',
    'DTSTART:19700101T000000',
    'TZOFFSETFROM:+0900',
    'TZOFFSETTO:+0900',
    'TZNAME:KST',
    'END:STANDARD',
    'END:VTIMEZONE',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=Asia/Seoul:${start}`,
    `DTEND;TZID=Asia/Seoul:${end}`,
    `SUMMARY:${escapeText(summary)}`,
    `DESCRIPTION:${escapeText(description)}`,
    'LOCATION:관양중학교',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(prepNote)}`,
    'TRIGGER:-PT11H30M',
    'END:VALARM',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(dayNote)}`,
    'TRIGGER:PT0M',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}

function safeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, '_').slice(0, 60)
}

/** .ics 파일을 만들어 내려받습니다. */
export function downloadAssessmentICS(source: IcsSource): void {
  const ics = buildAssessmentICS(source)
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `관양중_수행평가_${safeFileName(source.title)}.ics`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 3000)
}
