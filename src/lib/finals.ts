import { GRADES, type Grade } from './types'
import { WEEKDAYS, daysUntil, parseDate } from './utils'

/* ------------------------------------------------------------------ */
/* 2026학년도 2학기 2차 정기시험(기말고사) — 가정통신문 원문 그대로       */
/*                                                                     */
/* 출처(관양중학교 홈페이지 → 알림마당 → 가정통신문)                     */
/*  · 724번 2026학년도 1,2학년 2학기 2차 정기시험 안내 (2026.11.25 등록)  */
/*  · 717번 2026학년도 3학년 2학기 2차 정기시험 안내 (2026.10.29 등록)    */
/* 원문과 다르게 바꾸지 말고, 학교 공지가 새로 나오면 이 파일만 고칩니다.  */
/* ------------------------------------------------------------------ */

export interface FinalsNotice {
  no: number
  title: string
  url: string
  /** 등록일 (YYYY-MM-DD) */
  postedAt: string
  /** 첨부된 가정통신문 PDF 파일 이름 */
  fileName: string
}

export interface ExamDay {
  /** YYYY-MM-DD */
  date: string
  /** 예) 12월 14일 (월) */
  label: string
  /** 교시 순서대로 — '자기주도학습' 또는 시험 과목 */
  periods: string[]
}

export interface SubjectScope {
  subject: string
  /** 원문 표의 시험 범위를 줄바꿈 그대로 */
  scope: string
}

export interface Finals {
  grade: Grade
  notice: FinalsNotice
  days: ExamDay[]
  scopes: SubjectScope[]
}

const NOTICE_12: FinalsNotice = {
  no: 724,
  title: '2026학년도 1,2학년 2학기 2차 정기시험 안내',
  url: 'https://kwanyang-m.goeay.kr/kwanyang-m/na/ntt/selectNttInfo.do?mi=3967&bbsId=1530&nttSn=1339549',
  postedAt: '2026-11-25',
  fileName: '가정통신문 (2026학년도 1,2학년 2학기 2차 정기시험 안내).pdf',
}

const NOTICE_3: FinalsNotice = {
  no: 717,
  title: '2026학년도 3학년 2학기 2차 정기시험 안내',
  url: 'https://kwanyang-m.goeay.kr/kwanyang-m/na/ntt/selectNttInfo.do?mi=3967&bbsId=1530&nttSn=1336839',
  postedAt: '2026-10-29',
  fileName: '가정통신문 (2026학년도 3학년 2학기 2차 정기시험 안내).pdf',
}

const SELF_STUDY = '자기주도학습'

/** 724번 가정통신문 「시험 시간표」 표 그대로 */
const SCHEDULE_12: Record<1 | 2, { date: string; periods: string[] }[]> = {
  1: [
    { date: '2026-12-14', periods: [SELF_STUDY, '과학', '국어'] },
    { date: '2026-12-15', periods: [SELF_STUDY, '사회', '수학'] },
    { date: '2026-12-16', periods: [SELF_STUDY, SELF_STUDY, '영어'] },
  ],
  2: [
    { date: '2026-12-14', periods: [SELF_STUDY, '과학', '국어'] },
    { date: '2026-12-15', periods: [SELF_STUDY, '도덕', '수학'] },
    { date: '2026-12-16', periods: [SELF_STUDY, '역사', '영어'] },
  ],
}

/** 717번 가정통신문 「시험 시간표」 표 그대로 */
const SCHEDULE_3: { date: string; periods: string[] }[] = [
  { date: '2026-11-13', periods: [SELF_STUDY, '역사', '국어'] },
  { date: '2026-11-16', periods: [SELF_STUDY, '과학', '영어'] },
  { date: '2026-11-17', periods: [SELF_STUDY, '사회', '수학'] },
]

/** 724번 가정통신문 「시험 범위」 표 그대로 (1학년은 도덕·역사 없음) */
const SCOPES_12: Record<1 | 2, SubjectScope[]> = {
  1: [
    {
      subject: '국어',
      scope: [
        '1. 정보의 숲에서 길을 찾기',
        '  (1) 요약하며 읽기',
        '  (2) 정보를 전달하는 글 쓰기',
        '2. 단어는 나누어 보고, 매체는 견주어 보고',
        '  (1) 품사의 종류와 특성',
        '3. 갈등을 딛고 크는 우리들',
        '  (1) 갈등하고 화해하고',
        '4. 문제를 풀어내는 슬기로운 방법',
        '  (2) 주장하는 글 쓰기',
        '- 해당 범위 학습지',
      ].join('\n'),
    },
    { subject: '사회', scope: '7, 8, 9, 10단원 및 학습지' },
    {
      subject: '수학',
      scope: [
        'Ⅴ. 평면도형과 입체도형 1. 평면도형의 성질',
        '~ Ⅵ. 통계 1. 자료의 정리와 해석 02. 줄기와 잎 그림, 도수분포표',
        '(184쪽~244쪽, 251쪽~252쪽, 260쪽 1~3번, 261쪽 7~8번, 274쪽~276쪽)',
      ].join('\n'),
    },
    {
      subject: '과학',
      scope: [
        'Ⅳ. 물질의 상태 변화 Ⅴ. 힘의 작용',
        'Ⅵ. 기체의 성질 Ⅶ. 태양계',
        '(교과서 107-265쪽 및 해당 범위 활동지)',
      ].join('\n'),
    },
    {
      subject: '영어',
      scope: [
        '5. Think like Sherlock Holmes!',
        '6. Good for the Earth, Good for Us',
        '8. Be Smart Online',
        '교과서 p.76~107, p.124~141 및 학습지',
      ].join('\n'),
    },
  ],
  2: [
    {
      subject: '국어',
      scope: [
        '3. 세상과 주고받는 말과 글',
        '  (1) 상황에 맞게 문법 요소 활용하기',
        '  (2) 점검하고 조정하며 글 쓰기',
        '4. 매체로 보는 세상',
        '  (1) 매체 환경에서 바르게 읽기',
        '  (2) 현실을 재현하는 매체 자료 분석하기',
        '- 해당 범위 학습지',
      ].join('\n'),
    },
    {
      subject: '도덕',
      scope: ['Ⅱ-3. 성의 도덕적 의미 P.118~128', 'Ⅲ. 사회 공동체와의 관계 P.138~148, 156~166, 174~180'].join(
        '\n',
      ),
    },
    {
      subject: '역사',
      scope: [
        'Ⅲ. 세계 종교의 확산과 지역 문화의 발전 P.81~97',
        'Ⅳ. 지역 세계의 교류와 변화 P.100~117, P.125~135',
        'Ⅴ. 제국주의와 국민 국가 건설 운동 P.138~143',
      ].join('\n'),
    },
    {
      subject: '수학',
      scope: ['Ⅴ. 도형의 닮음과 피타고라스 정리 ~ Ⅵ. 확률', '(188~259쪽, 270~273쪽)'].join('\n'),
    },
    {
      subject: '과학',
      scope: [
        'Ⅵ. 동물과 에너지 Ⅶ. 전기와 자기 Ⅷ. 별과 우주',
        '(교과서 212-227쪽, 248-304쪽 및 해당 범위 활동지)',
      ].join('\n'),
    },
    {
      subject: '영어',
      scope: [
        '5. The City as a Canvas',
        "7. Let's Enjoy Festivals",
        '교과서 p.82~99, p.118~p.135 및 학습지',
      ].join('\n'),
    },
  ],
}

/** 717번 가정통신문 「시험 범위」 표 그대로 */
const SCOPES_3: SubjectScope[] = [
  {
    subject: '국어',
    scope: [
      '3. (1) 보고하는 글쓰기 (2) 문장의 짜임과 양상',
      '4. (1) 논증 방법 파악하며 읽기 (2) 설득 전략 분석하며 듣기',
      '- 선택학습 활동 1, 2',
      '- 해당 범위 학습지 (이 달의 시 포함)',
    ].join('\n'),
  },
  { subject: '사회', scope: '교과서 10~46쪽, 140쪽~158쪽, 180~198쪽 및 학습지' },
  {
    subject: '역사',
    scope: ['Ⅲ. 고려의 성립과 변천 P.82~101, P.108', 'Ⅳ. 조선의 성립과 발전 P.114~125, P.132~135'].join(
      '\n',
    ),
  },
  { subject: '수학', scope: 'Ⅴ. 원의 성질 164쪽~190쪽, 238쪽, 239쪽' },
  {
    subject: '과학',
    scope: ['Ⅱ. 기권과 날씨, Ⅶ. 별과 우주', '(교과서 64-93쪽, 226-261쪽 및 해당 범위 활동지)'].join('\n'),
  },
  { subject: '영어', scope: '교과서 100~135쪽 (해당 범위 학습지 포함)' },
]

function dayLabel(iso: string): string {
  const date = parseDate(iso)
  return `${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAYS[date.getDay()]})`
}

function toDays(rows: { date: string; periods: string[] }[]): ExamDay[] {
  return rows.map((row) => ({ date: row.date, label: dayLabel(row.date), periods: row.periods }))
}

const FINALS: Record<Grade, Finals> = {
  1: { grade: 1, notice: NOTICE_12, days: toDays(SCHEDULE_12[1]), scopes: SCOPES_12[1] },
  2: { grade: 2, notice: NOTICE_12, days: toDays(SCHEDULE_12[2]), scopes: SCOPES_12[2] },
  3: { grade: 3, notice: NOTICE_3, days: toDays(SCHEDULE_3), scopes: SCOPES_3 },
}

export function finalsFor(grade: Grade): Finals {
  return FINALS[grade]
}

/** 시험 보는 날(자기주도학습만 있는 날 제외)이 실제로 있는지 */
export function isExamSubject(label: string): boolean {
  return label !== SELF_STUDY
}

export function firstExamDate(grade: Grade): string {
  return FINALS[grade].days[0].date
}

export function lastExamDate(grade: Grade): string {
  const days = FINALS[grade].days
  return days[days.length - 1].date
}

/** 시험이 모두 끝났는지 (마지막 시험일이 지났는지) */
export function finalsFinished(grade: Grade, today: string): boolean {
  const last = lastExamDate(grade)
  // daysUntil 은 오늘 기준이라, 오늘 날짜를 인자로 받아 비교합니다.
  const target = parseDate(last).getTime()
  const base = parseDate(today).getTime()
  return target < base
}

export interface FinalsDday {
  /** 예) D-16 · D-DAY · 시행 완료 */
  label: string
  tone: 'urgent' | 'soon' | 'upcoming' | 'closed'
  /** 화면에 함께 보여 줄 짧은 설명 */
  caption: string
}

export function finalsDday(grade: Grade, today: string): FinalsDday {
  const last = lastExamDate(grade)
  const diffLast = Math.round((parseDate(last).getTime() - parseDate(today).getTime()) / 86_400_000)
  if (diffLast < 0) return { label: '시행 완료', tone: 'closed', caption: '시험이 끝났어요' }
  const first = firstExamDate(grade)
  const diffFirst = Math.round((parseDate(first).getTime() - parseDate(today).getTime()) / 86_400_000)
  const inExam = diffFirst < 0
  if (diffFirst === 0) return { label: 'D-DAY', tone: 'urgent', caption: '오늘 첫 시험!' }
  if (diffFirst <= 3) return { label: `D-${diffFirst}`, tone: 'urgent', caption: inExam ? '시험 기간' : '곧 시험' }
  if (diffFirst <= 7) return { label: `D-${diffFirst}`, tone: 'soon', caption: '곧 시험' }
  return { label: `D-${diffFirst}`, tone: 'upcoming', caption: '시험까지' }
}

/** 그 날짜에 시험 보는 과목만 (자기주도학습 제외) */
export function subjectsOnDay(day: ExamDay): string[] {
  return day.periods.filter(isExamSubject)
}

/** 과목 → 시험 보는 날/교시 (예: '12/14 2교시') */
export function slotOfSubject(grade: Grade, subject: string): string | null {
  for (const day of FINALS[grade].days) {
    const index = day.periods.indexOf(subject)
    if (index >= 0) {
      const date = parseDate(day.date)
      return `${date.getMonth() + 1}/${date.getDate()} ${index + 1}교시`
    }
  }
  return null
}

/* ------------------------------------------------------------------ */
/* 폰 캘린더(.ics) — 시험 날짜를 아이폰·안드로이드 기본 캘린더에 넣기     */
/* ------------------------------------------------------------------ */

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function icsStamp(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  )
}

function escapeText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;')
}

/**
 * 학년별 기말고사 일정을 .ics 로 만듭니다.
 * - 시험일마다 08:00~12:00 일정 하나
 * - 전날 20:00 준비 알림 + 당일 07:30 알림
 */
export function buildFinalsICS(grade: Grade): string {
  const finals = FINALS[grade]
  const stamp = icsStamp(new Date())
  const lines = [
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
  ]

  for (const day of finals.days) {
    const daySubjects = subjectsOnDay(day)
    const compact = day.date.replace(/-/g, '')
    const periodLines = day.periods
      .map((subject, index) => `${index + 1}교시 ${subject}`)
      .join(' / ')
    const scopeLines = daySubjects
      .map((subject) => {
        const scope = finals.scopes.find((row) => row.subject === subject)
        return scope ? `[${subject}] ${scope.scope.replace(/\n/g, ' ')}` : `[${subject}]`
      })
      .join('\n')

    lines.push(
      'BEGIN:VEVENT',
      `UID:gwanyang-finals-${grade}-${day.date}@gwanyang-helper`,
      `DTSTAMP:${stamp}`,
      `DTSTART;TZID=Asia/Seoul:${compact}T080000`,
      `DTEND;TZID=Asia/Seoul:${compact}T120000`,
      `SUMMARY:${escapeText(`[기말고사] ${grade}학년 ${day.label} · ${daySubjects.join('·')}`)}`,
      `DESCRIPTION:${escapeText(
        [
          `${grade}학년 2학기 2차 정기시험 (${finals.notice.no}번 가정통신문)`,
          periodLines,
          '',
          scopeLines,
          '',
          '관양중학교 스마트 학교생활 도우미에서 만든 일정입니다.',
        ].join('\n'),
      )}`,
      'LOCATION:관양중학교',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(`내일 ${grade}학년 기말고사! ${daySubjects.join('·')} 준비물을 챙기세요.`)}`,
      'TRIGGER:-PT12H',
      'END:VALARM',
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${escapeText(`오늘 기말고사! ${periodLines}`)}`,
      'TRIGGER:-PT30M',
      'END:VALARM',
      'END:VEVENT',
    )
  }

  lines.push('END:VCALENDAR', '')
  return lines.join('\r\n')
}

function safeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]/g, '').replace(/\s+/g, '_').slice(0, 60)
}

/** 학년 기말고사 일정 .ics 내려받기 */
export function downloadFinalsICS(grade: Grade, today: string): void {
  const ics = buildFinalsICS(grade)
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `관양중_${grade}학년_2학기기말고사_${safeFileName(today)}.ics`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 3000)
}

/** 1·2·3학년 전체를 한 번에 안내할 때 쓰는 요약 (학생회·방송용) */
export function finalsSummary(): string {
  return GRADES.map((grade) => {
    const finals = FINALS[grade]
    const days = finals.days
      .map((day) => {
        const date = parseDate(day.date)
        return `${date.getMonth()}/${date.getDate()}(${WEEKDAYS[date.getDay()]}) ${subjectsOnDay(day).join('·')}`
      })
      .join(', ')
    return `${grade}학년: ${days}`
  }).join('\n')
}

/** 오늘 남은 일수 (테스트·정렬용) */
export function daysToFirstExam(grade: Grade): number {
  return daysUntil(firstExamDate(grade))
}
