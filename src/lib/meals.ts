import { parseDate, toISODate, WEEKDAYS } from './utils'

/* ------------------------------------------------------------------ */
/* NEIS 교육청 급식 API                                                */
/* ------------------------------------------------------------------ */

/** 관양중학교 (경기도교육청) — NEIS 오픈 API에서 확인한 코드 */
export const NEIS_SCHOOL = {
  officeCode: 'J10',
  officeName: '경기도교육청',
  schoolCode: '7569055',
  schoolName: '관양중학교',
}

export interface MealDish {
  name: string
  allergens: number[]
}

export interface Meal {
  date: string
  mealName: string
  dishes: MealDish[]
  calorie: string
  calorieValue: number | null
  nutrition: string[]
}

export interface MealLoadResult {
  meals: Meal[]
  live: boolean
  error?: string
}

interface ApiMealRow {
  date: string
  mealName?: string
  dishes?: string
  calorie?: string
  nutrition?: string[]
}

/** 알레르기 유발 식품 1~19번 (학교급식 식단 표기 기준) */
export const ALLERGENS: Record<number, string> = {
  1: '난류',
  2: '우유',
  3: '메밀',
  4: '땅콩',
  5: '대두',
  6: '밀',
  7: '고등어',
  8: '게',
  9: '새우',
  10: '돼지고기',
  11: '복숭아',
  12: '토마토',
  13: '아황산류',
  14: '호두',
  15: '닭고기',
  16: '쇠고기',
  17: '오징어',
  18: '조개류',
  19: '잣',
}

/** "옥수수쌀밥 <br/>사골돼지고기국 (10)" → 메뉴명 + 알레르기 번호 */
export function parseDishes(raw?: string): MealDish[] {
  if (!raw) return []
  return raw
    .split(/<br\s*\/?>/i)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const matched = line.match(/^(.*?)\s*\(([\d.\s]+)\)\s*$/)
      if (!matched) return { name: line, allergens: [] }
      const name = matched[1].trim()
      const allergens = matched[2]
        .split('.')
        .map((value) => Number(value.trim()))
        .filter((value) => Number.isInteger(value) && value > 0 && value <= 19)
      return { name: name || line, allergens: Array.from(new Set(allergens)) }
    })
}

function toCalorieValue(calorie?: string): number | null {
  if (!calorie) return null
  const value = Number(calorie.replace(/[^0-9.]/g, ''))
  return Number.isFinite(value) && value > 0 ? value : null
}

function mapApiMeal(row: ApiMealRow): Meal {
  return {
    date: String(row.date ?? '').slice(0, 10),
    mealName: row.mealName?.trim() || '중식',
    dishes: parseDishes(row.dishes),
    calorie: row.calorie?.trim() || '',
    calorieValue: toCalorieValue(row.calorie),
    nutrition: Array.isArray(row.nutrition) ? row.nutrition.filter(Boolean) : [],
  }
}

/* ------------------------------------------------------------------ */
/* 네트워크가 막혔을 때 보여 줄 실제 NEIS 최근 급식 (2026-11-23~27, 30) */
/* ------------------------------------------------------------------ */

const FALLBACK_MEALS: ApiMealRow[] = [
  {
    date: '2026-11-23',
    mealName: '중식',
    dishes:
      '옥수수쌀밥 <br/>사골돼지고기국 (10)<br/>연근조림 (5.6.13.18)<br/>오징어고추장볶음 (5.6.13.17)<br/>배추김치 (9)<br/>바나나 ',
    calorie: '782.1 Kcal',
    nutrition: [
      '탄수화물(g) : 111.2',
      '단백질(g) : 46.9',
      '지방(g) : 14.6',
      '비타민A(R.E) : 175.6',
      '티아민(mg) : 1.0',
      '리보플라빈(mg) : 0.7',
      '비타민C(mg) : 24.2',
      '칼슘(mg) : 236.1',
      '철분(mg) : 3.6',
    ],
  },
  {
    date: '2026-11-24',
    mealName: '중식',
    dishes:
      '녹두밥 <br/>분짜 (10)<br/>북어달걀국 (1.5.6.13)<br/>연두부&양념장 (5.6.13)<br/>짜조롤(돼지고기+새우) (1.5.6.9.10.12.13)<br/>배추겉절이 (9)<br/>황금향 ',
    calorie: '970.0 Kcal',
    nutrition: [
      '탄수화물(g) : 113.1',
      '단백질(g) : 54.6',
      '지방(g) : 30.9',
      '비타민A(R.E) : 234.7',
      '티아민(mg) : 1.5',
      '리보플라빈(mg) : 0.5',
      '비타민C(mg) : 49.5',
      '칼슘(mg) : 222.1',
      '철분(mg) : 3.7',
    ],
  },
  {
    date: '2026-11-25',
    mealName: '중식',
    dishes:
      '미역미소국 (5.6)<br/>돼지고기메추리알장조림 (1.5.6.10.13)<br/>튀김만두&양배추무침 (1.5.6.10.13.16.18)<br/>들기름나물비빔밥 (5.6.13.18)<br/>깍두기 (9)<br/>블루베리포도주스 (13)',
    calorie: '758.3 Kcal',
    nutrition: [
      '탄수화물(g) : 116.7',
      '단백질(g) : 29.7',
      '지방(g) : 19.3',
      '비타민A(R.E) : 136.6',
      '티아민(mg) : 0.6',
      '리보플라빈(mg) : 0.5',
      '비타민C(mg) : 14.8',
      '칼슘(mg) : 257.2',
      '철분(mg) : 12.4',
    ],
  },
  {
    date: '2026-11-26',
    mealName: '중식',
    dishes:
      '고구마밥 <br/>콩비지찌개 (5.9.10)<br/>돼지갈비찜 (5.6.10.13)<br/>두부구이&양념장 (5.6.13)<br/>배추김치 (9)<br/>시리얼요거트 (2.5.6)',
    calorie: '874.3 Kcal',
    nutrition: [
      '탄수화물(g) : 114.2',
      '단백질(g) : 42.1',
      '지방(g) : 25.2',
      '비타민A(R.E) : 163.0',
      '티아민(mg) : 0.8',
      '리보플라빈(mg) : 1.0',
      '비타민C(mg) : 12.6',
      '칼슘(mg) : 455.8',
      '철분(mg) : 5.6',
    ],
  },
  {
    date: '2026-11-27',
    mealName: '중식',
    dishes:
      '흑미밥 <br/>햄모둠찌개 (1.2.5.6.9.10.13.15.16)<br/>삼색나물(도라지,고사리,시금치) (5.6.13)<br/>조기살양념구이 (5.6.13)<br/>열무김치 (9)<br/>배추김치 (9)<br/>파인애플 ',
    calorie: '730.4 Kcal',
    nutrition: [
      '탄수화물(g) : 102.4',
      '단백질(g) : 31.2',
      '지방(g) : 21.2',
      '비타민A(R.E) : 186.3',
      '티아민(mg) : 0.3',
      '리보플라빈(mg) : 0.6',
      '비타민C(mg) : 42.0',
      '칼슘(mg) : 250.8',
      '철분(mg) : 3.3',
    ],
  },
  {
    date: '2026-11-30',
    mealName: '중식',
    dishes:
      '가바현미밥 <br/>새우완탕면 (1.2.5.6.9.10.13.15.16.17.18)<br/>도라지오이생채 (5.6.13)<br/>반반치킨 (1.5.6.12.13.15)<br/>배추김치 (9)<br/>요구르트 (2)<br/>인절미 (5)',
    calorie: '880.3 Kcal',
    nutrition: [
      '탄수화물(g) : 140.1',
      '단백질(g) : 44.9',
      '지방(g) : 14.3',
      '비타민A(R.E) : 172.8',
      '티아민(mg) : 0.5',
      '리보플라빈(mg) : 0.4',
      '비타민C(mg) : 10.2',
      '칼슘(mg) : 306.9',
      '철분(mg) : 3.2',
    ],
  },
]

function fallbackMeals(from: string, to: string): Meal[] {
  return FALLBACK_MEALS.filter((row) => row.date >= from && row.date <= to).map(mapApiMeal)
}

/* ------------------------------------------------------------------ */
/* 불러오기 (Vercel Serverless Function / Vite 프록시)                 */
/* ------------------------------------------------------------------ */

const REQUEST_TIMEOUT_MS = 8000
/** 정적 meals.json 은 느린 학교 네트워크에서도 받을 수 있게 더 기다립니다. */
const STATIC_REQUEST_TIMEOUT_MS = 15000

/** 배포된 정적 급식 파일 (`/api/meals` 를 쓸 수 없는 정적 호스팅용, 매일 GitHub Actions 가 갱신) */
const STATIC_MEALS_URL = `${import.meta.env.BASE_URL}meals.json`

function parseMealsPayload(payload: unknown): ApiMealRow[] | null {
  if (
    typeof payload !== 'object' ||
    payload === null ||
    !Array.isArray((payload as { meals?: unknown }).meals)
  ) {
    return null
  }
  return (payload as { meals: ApiMealRow[] }).meals
}

async function requestMeals(from: string, to: string): Promise<Meal[]> {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)
  try {
    const response = await fetch(
      `/api/meals?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`,
      { headers: { accept: 'application/json' }, signal: controller.signal },
    )
    if (!response.ok) throw new Error(`NEIS 급식 API 응답 오류 (HTTP ${response.status})`)
    const payload = (await response.json()) as unknown
    const rows = parseMealsPayload(payload)
    if (!rows) throw new Error('NEIS 급식 API 응답 형식이 올바르지 않습니다.')
    return rows.map(mapApiMeal).sort((a, b) => a.date.localeCompare(b.date))
  } finally {
    window.clearTimeout(timer)
  }
}

interface StaticMealsResult {
  meals: Meal[]
  /** 요청한 기간이 meals.json 이 담고 있는 범위 안에 있는지 */
  covers: boolean
}

/**
 * 정적 호스팅(GitHub Pages)에서는 `/api/meals` 가 없으므로 미리 받아 둔 `meals.json` 을 씁니다.
 * 파일이 없거나(404·HTML 응답) 형식이 다르면 null 을 돌려줍니다.
 */
async function requestStaticMeals(from: string, to: string): Promise<StaticMealsResult | null> {
  try {
    const response = await fetch(STATIC_MEALS_URL, {
      headers: { accept: 'application/json' },
      cache: 'no-cache',
      signal: AbortSignal.timeout(STATIC_REQUEST_TIMEOUT_MS),
    })
    if (!response.ok) return null
    const contentType = response.headers.get('content-type') ?? ''
    if (!contentType.includes('json')) return null
    const payload = (await response.json()) as unknown
    const rows = parseMealsPayload(payload)
    if (!rows) return null
    const range = payload as { from?: unknown; to?: unknown }
    const start = typeof range.from === 'string' ? range.from.slice(0, 10) : ''
    const end = typeof range.to === 'string' ? range.to.slice(0, 10) : ''
    return {
      meals: rows
        .map(mapApiMeal)
        .filter((meal) => meal.date >= from && meal.date <= to)
        .sort((a, b) => a.date.localeCompare(b.date)),
      covers: Boolean(start && end && from >= start && to <= end),
    }
  } catch {
    return null
  }
}

/**
 * 이번 주(또는 지정 기간) 급식 목록.
 * 1) `/api/meals` (개발 서버·Vercel) → 2) 정적 호스팅용 `meals.json` (매일 GitHub Actions 가 갱신)
 * → 3) 둘 다 안 되면(오프라인·API 점검) 최근 실제 NEIS 식단 스냅샷.
 */
export async function loadMeals(from: string, to: string): Promise<MealLoadResult> {
  let apiError: unknown = null
  try {
    return { meals: await requestMeals(from, to), live: true }
  } catch (error) {
    apiError = error
  }

  const snapshot = await requestStaticMeals(from, to)
  if (snapshot && (snapshot.covers || snapshot.meals.length > 0)) {
    return { meals: snapshot.meals, live: true }
  }

  return {
    meals: fallbackMeals(from, to),
    live: false,
    error:
      apiError instanceof Error ? apiError.message : 'NEIS 급식 정보를 불러오지 못했습니다.',
  }
}

/* ------------------------------------------------------------------ */
/* 날짜 · 주간 계산                                                    */
/* ------------------------------------------------------------------ */

export function addDays(date: Date, days: number): Date {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

/** 해당 날짜가 속한 주의 월요일 (월~일 기준) */
export function mondayOf(date: Date): Date {
  const day = date.getDay() // 0(일) ~ 6(토)
  const offset = day === 0 ? -6 : 1 - day
  return addDays(date, offset)
}

/** 월요일부터 금요일까지 5일 (YYYY-MM-DD) */
export function weekDates(mondayIso: string): string[] {
  const monday = parseDate(mondayIso)
  return Array.from({ length: 5 }, (_, index) => toISODate(addDays(monday, index)))
}

/**
 * 처음 열었을 때 보여 줄 주와 날짜.
 * 평일이면 오늘, 토요일이면 이번 주 금요일, 일요일이면 다음 주 월요일을 고릅니다.
 */
export function currentWeekSelection(now = new Date()): { monday: string; selected: string } {
  const day = now.getDay()
  if (day === 6) {
    const monday = mondayOf(now)
    return { monday: toISODate(monday), selected: toISODate(addDays(monday, 4)) }
  }
  if (day === 0) {
    const monday = addDays(mondayOf(now), 7)
    return { monday: toISODate(monday), selected: toISODate(monday) }
  }
  return { monday: toISODate(mondayOf(now)), selected: toISODate(now) }
}

export function todayISO(): string {
  return toISODate(new Date())
}

/** 주 라벨: "이번 주" / "지난 주" / "다음 주" / "2주 뒤" */
export function weekRelationLabel(mondayIso: string, now = new Date()): string {
  const currentMonday = mondayOf(now).getTime()
  const target = parseDate(mondayIso).getTime()
  const weeks = Math.round((target - currentMonday) / (7 * 86_400_000))
  if (weeks === 0) return '이번 주'
  if (weeks === -1) return '지난 주'
  if (weeks === 1) return '다음 주'
  return weeks > 0 ? `${weeks}주 뒤` : `${Math.abs(weeks)}주 전`
}

export function formatWeekRange(mondayIso: string): string {
  const monday = parseDate(mondayIso)
  const friday = addDays(monday, 4)
  const left = `${monday.getMonth() + 1}.${monday.getDate()}`
  const right = `${friday.getMonth() + 1}.${friday.getDate()}`
  return `${left} ~ ${right}`
}

export function mealDateLabel(iso: string): string {
  const date = parseDate(iso)
  return `${date.getMonth() + 1}월 ${date.getDate()}일 (${WEEKDAYS[date.getDay()]})`
}

export function dayTab(iso: string): { weekday: string; day: string } {
  const date = parseDate(iso)
  return { weekday: WEEKDAYS[date.getDay()], day: String(date.getDate()) }
}

export function isWeekend(iso: string): boolean {
  const day = parseDate(iso).getDay()
  return day === 0 || day === 6
}

export function isSameWeek(mondayIso: string, now = new Date()): boolean {
  return toISODate(mondayOf(now)) === mondayIso
}
