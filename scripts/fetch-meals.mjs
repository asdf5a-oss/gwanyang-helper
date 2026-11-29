#!/usr/bin/env node
/**
 * 관양중학교 NEIS 자료를 받아 정적 파일로 저장합니다.
 *
 * - `public/meals.json`  : 급식 식단 (mealServiceDietInfo)
 * - `public/timetable.json`: 학년·반별 주간 시간표 + 학년별 실제 편성 교과목 (misTimetable, classInfo)
 * - `public/schedule.json` : NEIS 학사일정 + 관양중 가정통신문(시험 안내) — scripts/fetch-schedule.mjs
 *
 * GitHub Pages 같은 정적 호스팅에는 `/api/meals` 서버가 없어서,
 * GitHub Actions 가 매일 아침(평일 06:00 KST) 이 스크립트를 돌려 두 파일을 갱신합니다.
 * - 브라우저는 `/api/meals` 가 실패하면 `meals.json` 을, 시간표는 `timetable.json` 을 읽습니다.
 * - Node 18 이상 내장 fetch 만 사용합니다. (추가 패키지 없음)
 *
 * 실행: node scripts/fetch-meals.mjs
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { updateSchedule } from './fetch-schedule.mjs'

const OFFICE_CODE = 'J10' // 경기도교육청
const SCHOOL_CODE = '7569055' // 관양중학교
const SCHOOL_NAME = '관양중학교'
const OFFICE_NAME = '경기도교육청'
const MEAL_ENDPOINT = 'https://open.neis.go.kr/hub/mealServiceDietInfo'
const TIMETABLE_ENDPOINT = 'https://open.neis.go.kr/hub/misTimetable'
const CLASS_INFO_ENDPOINT = 'https://open.neis.go.kr/hub/classInfo'

/** 지난 7일 ~ 앞으로 14일 (KST 기준) */
const DAYS_BACK = 7
const DAYS_AHEAD = 14
/**
 * NEIS Open API 는 KEY 없이 호출하면 한 번의 응답에서 5건까지만 돌려줍니다.
 * (head.list_total_count 는 전체 건수를 알려 주지만 row 는 5건만 옵니다)
 * 그래서 요청 기간을 5일 단위로 쪼개 받고, 그래도 부족하면 반씩 나눠 다시 받습니다.
 */
const MEAL_CHUNK_DAYS = 5
/** NEIS 인증키(선택). 있으면 KEY 를 붙여 5건 제한 없이 받습니다. */
const NEIS_API_KEY = process.env.NEIS_API_KEY ?? ''
const TIMEOUT_MS = 15000
const TIMETABLE_TIMEOUT_MS = 20000
/** 시간표를 받아 둘 주 수 (이번 주 + 다음 주) */
const TIMETABLE_WEEKS = 2
/** 중학교 하루 최대 교시 (탐색 상한) */
const MAX_PERIOD = 8
/** NEIS 를 한꺼번에 너무 많이 부르지 않도록 */
const CONCURRENCY = 6
const RETRIES = 2

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const mealsPath = resolve(root, 'public/meals.json')
const timetablePath = resolve(root, 'public/timetable.json')

/* ------------------------------------------------------------------ */
/* 날짜 유틸 (KST 기준, UTC 연산으로 시간대 흔들림 방지)               */
/* ------------------------------------------------------------------ */

function kstDateString(date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

function kstParts(date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const get = (type) => parts.find((part) => part.type === type)?.value ?? ''
  return { year: Number(get('year')), month: Number(get('month')), day: Number(get('day')) }
}

function addDays(date, days) {
  const next = new Date(date.getTime())
  next.setUTCDate(next.getUTCDate() + days)
  return next
}

function isoToUtc(iso) {
  return new Date(`${iso}T00:00:00Z`)
}

function utcToIso(date) {
  return date.toISOString().slice(0, 10)
}

function addDaysIso(iso, days) {
  return utcToIso(addDays(isoToUtc(iso), days))
}

/** 해당 날짜가 속한 주의 월요일 (월~일 기준) */
function mondayOfIso(iso) {
  const day = isoToUtc(iso).getUTCDay()
  return addDaysIso(iso, day === 0 ? -6 : 1 - day)
}

function compact(isoDate) {
  return isoDate.replace(/-/g, '')
}

function isoFromCompact(value) {
  const text = String(value ?? '').replace(/[^0-9]/g, '')
  if (!/^\d{8}$/.test(text)) return null
  return `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)}`
}

/* ------------------------------------------------------------------ */
/* NEIS 공통 호출                                                      */
/* ------------------------------------------------------------------ */

function readResult(body, tag) {
  const first = body?.[tag]?.[0]
  if (first && typeof first === 'object' && Array.isArray(first.head)) {
    const result = first.head[1]?.RESULT
    if (result) return result
  }
  return body?.RESULT
}

function readRows(body, tag) {
  const result = readResult(body, tag)
  if (result?.CODE === 'INFO-200') return [] // 해당 조건 자료 없음(주말·방학·미게시)
  if (result?.CODE && result.CODE !== 'INFO-000') {
    throw new Error(result.MESSAGE || `NEIS 오류 (${result.CODE})`)
  }
  const block = body?.[tag]?.[1]
  const rawRows = block?.row
  return Array.isArray(rawRows) ? rawRows : rawRows ? [rawRows] : []
}

function readTotalCount(body, tag) {
  const first = body?.[tag]?.[0]
  const count = Number(first?.head?.[0]?.list_total_count)
  return Number.isFinite(count) ? count : null
}

/** 응답 rows 와 함께 head.list_total_count(전체 건수)를 돌려줍니다. */
async function fetchNeisPage(endpoint, tag, params, timeout = TIMETABLE_TIMEOUT_MS) {
  const url = new URL(endpoint)
  url.searchParams.set('Type', 'json')
  url.searchParams.set('pIndex', '1')
  url.searchParams.set('pSize', '100')
  url.searchParams.set('ATPT_OFCDC_SC_CODE', OFFICE_CODE)
  url.searchParams.set('SD_SCHUL_CODE', SCHOOL_CODE)
  if (NEIS_API_KEY) url.searchParams.set('KEY', NEIS_API_KEY)
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, String(value))
  }

  let lastError
  for (let attempt = 0; attempt <= RETRIES; attempt += 1) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(timeout) })
      if (!response.ok) throw new Error(`NEIS 응답 오류 (HTTP ${response.status})`)
      const text = await response.text()
      const body = JSON.parse(text)
      return { rows: readRows(body, tag), totalCount: readTotalCount(body, tag) }
    } catch (error) {
      lastError = error
      if (attempt < RETRIES) await new Promise((done) => setTimeout(done, 400 * (attempt + 1)))
    }
  }
  throw lastError instanceof Error ? lastError : new Error('NEIS 조회에 실패했습니다.')
}

async function fetchNeis(endpoint, tag, params, timeout = TIMETABLE_TIMEOUT_MS) {
  const { rows } = await fetchNeisPage(endpoint, tag, params, timeout)
  return rows
}

/* ------------------------------------------------------------------ */
/* 1) 급식                                                             */
/* ------------------------------------------------------------------ */

function splitNutrition(raw) {
  if (typeof raw !== 'string') return []
  return raw
    .split(/<br\s*\/?>/i)
    .map((line) => line.trim())
    .filter(Boolean)
}

/** 두 날짜(YYYY-MM-DD) 사이 일수 */
function daysBetweenIso(from, to) {
  return Math.round((isoToUtc(to).getTime() - isoToUtc(from).getTime()) / 86_400_000)
}

/**
 * 한 구간(최대 5일)을 조회합니다.
 * 응답이 5건 제한으로 잘렸으면(totalCount > 실제 행 수) 기간을 반으로 나눠 다시 받습니다.
 */
async function fetchMealRowsWithin(from, to) {
  const { rows, totalCount } = await fetchNeisPage(
    MEAL_ENDPOINT,
    'mealServiceDietInfo',
    {
      MLSV_FROM_YMD: compact(from),
      MLSV_TO_YMD: compact(to),
    },
    TIMEOUT_MS,
  )

  if (totalCount !== null && totalCount > rows.length && from !== to) {
    const middle = addDaysIso(from, Math.floor(daysBetweenIso(from, to) / 2))
    const left = await fetchMealRowsWithin(from, middle)
    await new Promise((done) => setTimeout(done, 150))
    const right = await fetchMealRowsWithin(addDaysIso(middle, 1), to)
    return [...left, ...right]
  }
  return rows
}

async function fetchMeals(from, to) {
  const collected = []
  let cursor = from
  while (cursor <= to) {
    const chunkLast = addDaysIso(cursor, MEAL_CHUNK_DAYS - 1)
    const chunkTo = chunkLast > to ? to : chunkLast
    collected.push(...(await fetchMealRowsWithin(cursor, chunkTo)))
    if (chunkTo < to) await new Promise((done) => setTimeout(done, 150))
    cursor = addDaysIso(chunkTo, 1)
  }

  // 날짜·식사코드 기준 중복 제거 후 정렬
  const byKey = new Map()
  for (const row of collected) {
    const date = isoFromCompact(row.MLSV_YMD)
    if (!date) continue
    const meal = {
      date,
      mealCode: String(row.MMEAL_SC_CODE ?? ''),
      mealName: String(row.MMEAL_SC_NM ?? '중식').trim() || '중식',
      dishes: String(row.DDISH_NM ?? '').trim(),
      calorie: String(row.CAL_INFO ?? '').trim(),
      nutrition: splitNutrition(row.NTR_INFO),
    }
    byKey.set(`${meal.date}#${meal.mealCode}`, meal)
  }

  return [...byKey.values()].sort(
    (a, b) => a.date.localeCompare(b.date) || a.mealCode.localeCompare(b.mealCode),
  )
}

async function readJson(path) {
  try {
    const text = await readFile(path, 'utf8')
    return JSON.parse(text)
  } catch {
    return null
  }
}

async function updateMeals(now) {
  const from = kstDateString(addDays(now, -DAYS_BACK))
  const to = kstDateString(addDays(now, DAYS_AHEAD))

  let meals
  try {
    meals = await fetchMeals(from, to)
  } catch (error) {
    const existing = await readJson(mealsPath)
    if (Array.isArray(existing?.meals)) {
      console.warn(`[fetch-meals] NEIS 조회 실패(${error.message}) — 기존 meals.json 을 유지합니다.`)
      return false
    }
    throw error
  }

  const payload = {
    ok: true,
    source: 'neis',
    school: { name: SCHOOL_NAME, office: OFFICE_NAME, schoolCode: SCHOOL_CODE },
    from,
    to,
    fetchedAt: now.toISOString(),
    meals,
  }

  await mkdir(dirname(mealsPath), { recursive: true })
  await writeFile(mealsPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8')
  console.log(`[fetch-meals] ${from} ~ ${to} · ${meals.length}건 저장 → public/meals.json`)
  return true
}

/* ------------------------------------------------------------------ */
/* 2) 시간표 (학년·반별 주간 + 학년별 실제 교과목)                     */
/* ------------------------------------------------------------------ */

/** 창의적 체험활동(창체) — 교과목 목록에서 뺍니다. */
const ACTIVITY_SUBJECT_RE =
  /^(자율활동|자율·자치활동|자율자치활동|자치활동|동아리활동|진로활동|봉사활동|창의적\s*체험활동|창체|특별활동|기타)$/

/** 학교 교육과정 편제 순서 (없는 교과는 뒤에 가나다순) */
const SUBJECT_ORDER = [
  '국어',
  '도덕',
  '사회',
  '역사',
  '수학',
  '과학',
  '기술·가정',
  '정보',
  '체육',
  '음악',
  '미술',
  '영어',
  '한문',
  '생활 중국어',
  '중국어',
  '일본어',
  '미래사회와 진로',
  '진로와 직업',
]

const DEFAULT_CLASSES = { 1: [1, 2, 3], 2: [1, 2, 3, 4], 3: [1, 2, 3, 4] }

function academicYear(now) {
  const { year, month } = kstParts(now)
  // 학년도는 3월 시작 — 1·2월은 전년도
  return month >= 3 ? year : year - 1
}

async function fetchClasses(ay, fallback) {
  const classes = {}
  for (const grade of [1, 2, 3]) {
    try {
      const rows = await fetchNeis(CLASS_INFO_ENDPOINT, 'classInfo', {
        AY: String(ay),
        GRADE: String(grade),
      })
      const numbers = rows
        .map((row) => Number(row.CLASS_NM))
        .filter((value) => Number.isInteger(value) && value > 0)
      classes[grade] = numbers.length > 0
        ? Array.from(new Set(numbers)).sort((a, b) => a - b)
        : fallback[grade] ?? DEFAULT_CLASSES[grade]
    } catch (error) {
      console.warn(`[fetch-meals] ${grade}학년 학급 목록 조회 실패(${error.message}) — 이전 값을 사용합니다.`)
      classes[grade] = fallback[grade] ?? DEFAULT_CLASSES[grade]
    }
  }
  return classes
}

/**
 * 하루치 시간표. NEIS 가 한 번에 일부 교시만 돌려줄 때(자료 제한)를 대비해
 * 남은 교시는 PERIO 로 하나씩 확인합니다.
 */
async function fetchDay(grade, classNo, ymd) {
  const rows = await fetchNeis(TIMETABLE_ENDPOINT, 'misTimetable', {
    GRADE: String(grade),
    CLASS_NM: String(classNo),
    ALL_TI_YMD: compact(ymd),
  })

  const byPeriod = new Map()
  for (const row of rows) {
    const period = Number(row.PERIO)
    const subject = String(row.ITRT_CNTNT ?? '').trim()
    if (Number.isInteger(period) && period > 0 && subject) byPeriod.set(period, subject)
  }

  let highest = byPeriod.size > 0 ? Math.max(...byPeriod.keys()) : 0
  if (rows.length >= 5 && highest < MAX_PERIOD) {
    for (let period = highest + 1; period <= MAX_PERIOD; period += 1) {
      let extra = []
      try {
        extra = await fetchNeis(TIMETABLE_ENDPOINT, 'misTimetable', {
          GRADE: String(grade),
          CLASS_NM: String(classNo),
          ALL_TI_YMD: compact(ymd),
          PERIO: String(period),
        })
      } catch {
        break
      }
      const hit = extra.find((row) => Number(row.PERIO) === period)
      const subject = String(hit?.ITRT_CNTNT ?? '').trim()
      if (!subject) break
      byPeriod.set(period, subject)
    }
  }

  return byPeriod
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length)
  let cursor = 0
  async function run() {
    while (cursor < items.length) {
      const index = cursor
      cursor += 1
      results[index] = await worker(items[index], index)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, run))
  return results
}

function sortSubjects(subjects) {
  const rank = (name) => {
    const index = SUBJECT_ORDER.indexOf(name)
    return index === -1 ? SUBJECT_ORDER.length : index
  }
  return Array.from(new Set(subjects)).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, 'ko'))
}

async function updateTimetable(now, todayIso) {
  const existing = await readJson(timetablePath)
  const ay = academicYear(now)
  const classes = await fetchClasses(ay, existing?.classesByGrade ?? DEFAULT_CLASSES)

  const firstMonday = mondayOfIso(todayIso)
  const weekMondays = Array.from({ length: TIMETABLE_WEEKS }, (_, index) => addDaysIso(firstMonday, index * 7))

  const tasks = []
  for (const monday of weekMondays) {
    for (let offset = 0; offset < 5; offset += 1) {
      const day = addDaysIso(monday, offset)
      for (const grade of [1, 2, 3]) {
        for (const classNo of classes[grade]) {
          tasks.push({ monday, day, grade, classNo })
        }
      }
    }
  }

  let failed = 0
  const results = await mapLimit(tasks, CONCURRENCY, async (task) => {
    try {
      const byPeriod = await fetchDay(task.grade, task.classNo, task.day)
      return { ...task, byPeriod }
    } catch (error) {
      failed += 1
      console.warn(
        `[fetch-meals] 시간표 조회 실패 ${task.grade}-${task.classNo} ${task.day} (${error.message})`,
      )
      return { ...task, byPeriod: null }
    }
  })

  const weeks = []
  for (const monday of weekMondays) {
    const days = Array.from({ length: 5 }, (_, offset) => addDaysIso(monday, offset))
    const classMap = {}
    let filled = 0
    for (const grade of [1, 2, 3]) {
      for (const classNo of classes[grade]) {
        const key = `${grade}-${classNo}`
        const previousWeek = existing?.weeks?.find((week) => week.monday === monday)?.classes?.[key]
        const rows = days.map((day, dayIndex) => {
          const found = results.find(
            (row) => row.monday === monday && row.day === day && row.grade === grade && row.classNo === classNo,
          )
          const byPeriod = found?.byPeriod
          const previous = Array.isArray(previousWeek?.[dayIndex]) ? previousWeek[dayIndex] : null
          if (!byPeriod || byPeriod.size === 0) {
            if (previous) filled += 1
            return previous ?? []
          }
          const length = Math.max(...byPeriod.keys())
          const cells = Array.from({ length }, (_, index) => byPeriod.get(index + 1) ?? null)
          if (cells.some(Boolean)) filled += 1
          return cells
        })
        classMap[key] = rows
      }
    }
    if (filled > 0) weeks.push({ monday, days, classes: classMap })
  }

  if (weeks.length === 0) {
    if (Array.isArray(existing?.weeks) && existing.weeks.length > 0) {
      console.warn('[fetch-meals] 시간표 자료가 없어 기존 timetable.json 을 유지합니다.')
      return false
    }
    throw new Error('시간표 자료를 하나도 받지 못했습니다.')
  }

  const subjectsByGrade = {}
  for (const grade of [1, 2, 3]) {
    const collected = []
    for (const week of weeks) {
      for (const classNo of classes[grade]) {
        const rows = week.classes[`${grade}-${classNo}`] ?? []
        for (const day of rows) {
          for (const subject of day ?? []) {
            if (subject && !ACTIVITY_SUBJECT_RE.test(subject)) collected.push(subject)
          }
        }
      }
    }
    const previous = existing?.subjectsByGrade?.[grade]
    subjectsByGrade[grade] = collected.length > 0 ? sortSubjects(collected) : Array.isArray(previous) ? previous : []
  }

  const periodCount = Math.max(
    7,
    ...weeks.flatMap((week) =>
      Object.values(week.classes).flatMap((rows) => rows.map((day) => (Array.isArray(day) ? day.length : 0))),
    ),
  )

  const payload = {
    ok: true,
    source: 'neis',
    school: { name: SCHOOL_NAME, office: OFFICE_NAME, schoolCode: SCHOOL_CODE },
    academicYear: ay,
    semester: kstParts(now).month >= 3 && kstParts(now).month <= 8 ? '1' : '2',
    fetchedAt: now.toISOString(),
    classesByGrade: classes,
    subjectsByGrade,
    periodCount,
    weeks,
  }

  await mkdir(dirname(timetablePath), { recursive: true })
  await writeFile(timetablePath, `${JSON.stringify(payload, null, 1)}\n`, 'utf8')
  const total = weeks.reduce(
    (sum, week) => sum + Object.keys(week.classes).length,
    0,
  )
  console.log(
    `[fetch-meals] 시간표 ${weeks.length}주 · ${total}개 반 저장 (1학년 ${subjectsByGrade[1].length}과목, 2학년 ${subjectsByGrade[2].length}과목, 3학년 ${subjectsByGrade[3].length}과목) → public/timetable.json`,
  )
  if (failed > 0) console.warn(`[fetch-meals] 시간표 ${failed}건은 조회하지 못해 이전 값을 채웠습니다.`)
  return true
}

/* ------------------------------------------------------------------ */

async function main() {
  const now = new Date()
  const todayIso = kstDateString(now)

  const results = await Promise.allSettled([
    updateMeals(now),
    updateTimetable(now, todayIso),
    updateSchedule(),
  ])
  const mealsOk = results[0].status === 'fulfilled' && results[0].value
  const timetableOk = results[1].status === 'fulfilled' && results[1].value
  const scheduleOk = results[2].status === 'fulfilled' && results[2].value

  for (const result of results) {
    if (result.status === 'rejected') {
      console.error(`[fetch-meals] 실패: ${result.reason instanceof Error ? result.reason.message : result.reason}`)
    }
  }
  // 학사일정·가정통신문은 부가 자료라서, 이것만 실패해도 배포를 막지 않습니다.
  if (!mealsOk && !timetableOk && !scheduleOk) process.exitCode = 1
}

main().catch((error) => {
  console.error(`[fetch-meals] 실패: ${error instanceof Error ? error.message : error}`)
  process.exitCode = 1
})
