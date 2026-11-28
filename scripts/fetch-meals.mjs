#!/usr/bin/env node
/**
 * 관양중학교 NEIS 급식 식단을 받아 `public/meals.json` 으로 저장합니다.
 *
 * - GitHub Pages 같은 정적 호스팅에는 `/api/meals` 서버가 없어서,
 *   GitHub Actions 가 매일 아침 이 스크립트를 돌려 `meals.json` 을 갱신합니다.
 * - 브라우저는 `/api/meals` 가 실패하면 이 파일을 읽어 "NEIS 자동 연동"으로 보여 줍니다.
 * - Node 18 이상 내장 fetch 만 사용합니다. (추가 패키지 없음)
 *
 * 실행: node scripts/fetch-meals.mjs
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const OFFICE_CODE = 'J10' // 경기도교육청
const SCHOOL_CODE = '7569055' // 관양중학교
const SCHOOL_NAME = '관양중학교'
const OFFICE_NAME = '경기도교육청'
const ENDPOINT = 'https://open.neis.go.kr/hub/mealServiceDietInfo'

/** 지난 7일 ~ 앞으로 14일 (KST 기준) */
const DAYS_BACK = 7
const DAYS_AHEAD = 14
const TIMEOUT_MS = 15000

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outputPath = resolve(root, 'public/meals.json')

function kstDateString(date) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

function addDays(date, days) {
  const next = new Date(date.getTime())
  next.setUTCDate(next.getUTCDate() + days)
  return next
}

function compact(isoDate) {
  return isoDate.replace(/-/g, '')
}

function isoFromCompact(value) {
  const text = String(value ?? '').replace(/[^0-9]/g, '')
  if (!/^\d{8}$/.test(text)) return null
  return `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)}`
}

function splitNutrition(raw) {
  if (typeof raw !== 'string') return []
  return raw
    .split(/<br\s*\/?>/i)
    .map((line) => line.trim())
    .filter(Boolean)
}

function readResult(body) {
  const first = body?.mealServiceDietInfo?.[0]
  if (first && typeof first === 'object' && Array.isArray(first.head)) {
    const result = first.head[1]?.RESULT
    if (result) return result
  }
  return body?.RESULT
}

async function fetchMeals(from, to) {
  const url = new URL(ENDPOINT)
  url.searchParams.set('Type', 'json')
  url.searchParams.set('pIndex', '1')
  url.searchParams.set('pSize', '100')
  url.searchParams.set('ATPT_OFCDC_SC_CODE', OFFICE_CODE)
  url.searchParams.set('SD_SCHUL_CODE', SCHOOL_CODE)
  url.searchParams.set('MLSV_FROM_YMD', compact(from))
  url.searchParams.set('MLSV_TO_YMD', compact(to))

  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) })
  if (!response.ok) throw new Error(`NEIS 응답 오류 (HTTP ${response.status})`)

  const text = await response.text()
  let body
  try {
    body = JSON.parse(text)
  } catch {
    throw new Error('NEIS 응답을 JSON 으로 읽지 못했습니다.')
  }

  const result = readResult(body)
  if (result?.CODE === 'INFO-200') return [] // 해당 기간 식단 없음(주말·방학·미게시)
  if (result?.CODE && result.CODE !== 'INFO-000') {
    throw new Error(result.MESSAGE || `NEIS 오류 (${result.CODE})`)
  }

  const rowBlock = body?.mealServiceDietInfo?.[1]
  const rawRows = rowBlock?.row
  const rows = Array.isArray(rawRows) ? rawRows : rawRows ? [rawRows] : []

  return rows
    .map((row) => {
      const date = isoFromCompact(row.MLSV_YMD)
      if (!date) return null
      return {
        date,
        mealCode: String(row.MMEAL_SC_CODE ?? ''),
        mealName: String(row.MMEAL_SC_NM ?? '중식').trim() || '중식',
        dishes: String(row.DDISH_NM ?? '').trim(),
        calorie: String(row.CAL_INFO ?? '').trim(),
        nutrition: splitNutrition(row.NTR_INFO),
      }
    })
    .filter(Boolean)
    .sort((a, b) => a.date.localeCompare(b.date) || a.mealCode.localeCompare(b.mealCode))
}

/** 기존 파일 (NEIS 가 잠시 막혔을 때 그대로 유지하기 위해) */
async function readExisting() {
  try {
    const text = await readFile(outputPath, 'utf8')
    const payload = JSON.parse(text)
    return Array.isArray(payload?.meals) ? payload : null
  } catch {
    return null
  }
}

async function main() {
  const now = new Date()
  const from = kstDateString(addDays(now, -DAYS_BACK))
  const to = kstDateString(addDays(now, DAYS_AHEAD))

  let meals
  try {
    meals = await fetchMeals(from, to)
  } catch (error) {
    const existing = await readExisting()
    if (existing) {
      console.warn(`[fetch-meals] NEIS 조회 실패(${error.message}) — 기존 meals.json 을 유지합니다.`)
      return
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

  await mkdir(dirname(outputPath), { recursive: true })
  await writeFile(outputPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8')
  console.log(`[fetch-meals] ${from} ~ ${to} · ${meals.length}건 저장 → public/meals.json`)
}

main().catch((error) => {
  console.error(`[fetch-meals] 실패: ${error instanceof Error ? error.message : error}`)
  process.exitCode = 1
})
