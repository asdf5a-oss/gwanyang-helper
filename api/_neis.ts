/**
 * NEIS(나이스 교육정보 개방 포털) 학교급식 식단 프록시의 공통 구현.
 *
 * - `api/meals.ts` (Vercel Serverless Function) 과 `vite.config.ts` (개발·프리뷰 프록시)가 함께 사용합니다.
 * - 브라우저에서 NEIS 를 직접 부르면 CORS 로 막히기 때문에 서버에서 대신 호출합니다.
 * - 관양중학교 코드는 공공데이터포털/NEIS 에서 확인한 값입니다.
 */

export const NEIS_OFFICE_CODE = 'J10'
export const NEIS_OFFICE_NAME = '경기도교육청'
export const NEIS_SCHOOL_CODE = '7569055'
export const NEIS_SCHOOL_NAME = '관양중학교'

const NEIS_ENDPOINT = 'https://open.neis.go.kr/hub/mealServiceDietInfo'
const MAX_RANGE_DAYS = 31
const REQUEST_TIMEOUT_MS = 9000

export interface NeisMeal {
  /** YYYY-MM-DD */
  date: string
  mealCode: string
  mealName: string
  /** NEIS 원문 (예: "흑미밥 <br/>햄모둠찌개 (1.2.5.6)") — 브라우저에서 메뉴/알레르기로 나눕니다. */
  dishes: string
  calorie: string
  nutrition: string[]
}

export interface MealsPayload {
  ok: true
  source: 'neis'
  school: { name: string; office: string; schoolCode: string }
  from: string
  to: string
  fetchedAt: string
  meals: NeisMeal[]
}

export class NeisError extends Error {
  /** 응답으로 내려 줄 HTTP 상태 코드 (잘못된 요청 400 / NEIS·네트워크 오류 502) */
  readonly status: number

  constructor(message: string, status = 502) {
    super(message)
    this.name = 'NeisError'
    this.status = status
  }
}

/** 한국 시간(KST) 기준 오늘 날짜 (YYYY-MM-DD) */
export function kstToday(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

/** "20261123" 또는 "2026-11-23" → "20261123" (유효하지 않으면 null) */
export function compactDate(value: string | null | undefined): string | null {
  if (!value) return null
  const compact = value.trim().replace(/[^0-9]/g, '')
  if (!/^\d{8}$/.test(compact)) return null
  const year = Number(compact.slice(0, 4))
  const month = Number(compact.slice(4, 6))
  const day = Number(compact.slice(6, 8))
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }
  return compact
}

function isoFromCompact(compact: string): string {
  return `${compact.slice(0, 4)}-${compact.slice(4, 6)}-${compact.slice(6, 8)}`
}

function daysBetween(from: string, to: string): number {
  const left = Date.UTC(
    Number(from.slice(0, 4)),
    Number(from.slice(4, 6)) - 1,
    Number(from.slice(6, 8)),
  )
  const right = Date.UTC(
    Number(to.slice(0, 4)),
    Number(to.slice(4, 6)) - 1,
    Number(to.slice(6, 8)),
  )
  return Math.round((right - left) / 86_400_000)
}

function splitNutrition(raw: unknown): string[] {
  if (typeof raw !== 'string') return []
  return raw
    .split(/<br\s*\/?>/i)
    .map((line) => line.trim())
    .filter(Boolean)
}

interface NeisResult {
  CODE?: string
  MESSAGE?: string
}

interface NeisResponse {
  RESULT?: NeisResult
  mealServiceDietInfo?: Array<{ head?: unknown; row?: unknown }>
}

function readResult(body: NeisResponse): NeisResult | undefined {
  const first = body.mealServiceDietInfo?.[0]
  if (first && typeof first === 'object' && 'head' in first && Array.isArray(first.head)) {
    const result = (first.head[1] as { RESULT?: NeisResult } | undefined)?.RESULT
    if (result) return result
  }
  return body.RESULT
}

/**
 * NEIS 급식 식단을 조회합니다.
 * @throws {NeisError} 날짜 형식·기간이 잘못되었거나 NEIS/네트워크 오류일 때
 */
export async function fetchMeals(
  fromInput: string,
  toInput: string,
  apiKey?: string,
): Promise<MealsPayload> {
  const from = compactDate(fromInput)
  const to = compactDate(toInput)
  if (!from || !to) throw new NeisError('날짜는 YYYYMMDD 또는 YYYY-MM-DD 형식이어야 합니다.', 400)
  if (from > to) throw new NeisError('시작일이 종료일보다 늦습니다.', 400)
  if (daysBetween(from, to) > MAX_RANGE_DAYS) {
    throw new NeisError(`한 번에 ${MAX_RANGE_DAYS}일까지만 조회할 수 있습니다.`, 400)
  }

  const url = new URL(NEIS_ENDPOINT)
  url.searchParams.set('Type', 'json')
  url.searchParams.set('pIndex', '1')
  url.searchParams.set('pSize', '100')
  url.searchParams.set('ATPT_OFCDC_SC_CODE', NEIS_OFFICE_CODE)
  url.searchParams.set('SD_SCHUL_CODE', NEIS_SCHOOL_CODE)
  url.searchParams.set('MLSV_FROM_YMD', from)
  url.searchParams.set('MLSV_TO_YMD', to)
  if (apiKey) url.searchParams.set('KEY', apiKey)

  let response: Response
  try {
    // NEIS 는 accept 헤더가 붙으면 500 을 돌려주는 경우가 있어 헤더 없이 호출합니다.
    response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
  } catch {
    throw new NeisError('NEIS 서버에 연결하지 못했습니다.')
  }
  if (!response.ok) throw new NeisError(`NEIS 응답 오류 (HTTP ${response.status})`)

  const text = await response.text()
  let body: NeisResponse
  try {
    body = JSON.parse(text) as NeisResponse
  } catch {
    throw new NeisError('NEIS 응답을 해석하지 못했습니다.')
  }

  const result = readResult(body)
  if (result?.CODE === 'INFO-200') {
    return {
      ok: true,
      source: 'neis',
      school: {
        name: NEIS_SCHOOL_NAME,
        office: NEIS_OFFICE_NAME,
        schoolCode: NEIS_SCHOOL_CODE,
      },
      from: isoFromCompact(from),
      to: isoFromCompact(to),
      fetchedAt: new Date().toISOString(),
      meals: [],
    }
  }
  if (result && result.CODE && result.CODE !== 'INFO-000') {
    throw new NeisError(result.MESSAGE || `NEIS 오류 (${result.CODE})`)
  }

  const rowBlock = body.mealServiceDietInfo?.[1] as { row?: unknown } | undefined
  const rawRows = rowBlock?.row
  const rows = Array.isArray(rawRows) ? rawRows : rawRows ? [rawRows] : []

  const meals: NeisMeal[] = rows
    .map((raw) => raw as Record<string, unknown>)
    .map((row) => {
      const compact = compactDate(String(row.MLSV_YMD ?? ''))
      if (!compact) return null
      return {
        date: isoFromCompact(compact),
        mealCode: String(row.MMEAL_SC_CODE ?? ''),
        mealName: String(row.MMEAL_SC_NM ?? '중식').trim() || '중식',
        dishes: String(row.DDISH_NM ?? '').trim(),
        calorie: String(row.CAL_INFO ?? '').trim(),
        nutrition: splitNutrition(row.NTR_INFO),
      } satisfies NeisMeal
    })
    .filter((meal): meal is NeisMeal => meal !== null)
    .sort((a, b) => a.date.localeCompare(b.date) || a.mealCode.localeCompare(b.mealCode))

  return {
    ok: true,
    source: 'neis',
    school: { name: NEIS_SCHOOL_NAME, office: NEIS_OFFICE_NAME, schoolCode: NEIS_SCHOOL_CODE },
    from: isoFromCompact(from),
    to: isoFromCompact(to),
    fetchedAt: new Date().toISOString(),
    meals,
  }
}
