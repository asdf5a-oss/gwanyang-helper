#!/usr/bin/env node
/**
 * 관양중학교 학사일정 + 가정통신문(정기시험 안내)을 받아 정적 파일로 저장합니다.
 *
 * - `public/schedule.json`
 *   · events  : NEIS(SchoolSchedule) 학사일정 — 개학식·방학·종업식·졸업식·공휴일·행사
 *               (NEIS 에는 중간·기말고사 같은 정기시험이 등록되지 않습니다)
 *   · notices : 관양중 홈페이지 가정통신문 중 정기시험·수행평가 관련 게시글
 *               (제목·게시글 번호·등록일·원문 링크)
 *
 * GitHub Actions 가 매일 아침(평일 06:00 KST) 이 스크립트를 돌려 파일을 갱신합니다.
 * - 한쪽 자료를 못 받아 오면 그 부분은 기존 schedule.json 값을 그대로 유지합니다.
 * - Node 18 이상 내장 fetch 만 사용합니다. (추가 패키지 없음)
 *
 * 실행: node scripts/fetch-schedule.mjs
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const OFFICE_CODE = 'J10' // 경기도교육청
const SCHOOL_CODE = '7569055' // 관양중학교
const SCHOOL_NAME = '관양중학교'
const OFFICE_NAME = '경기도교육청'
const SCHEDULE_ENDPOINT = 'https://open.neis.go.kr/hub/SchoolSchedule'

/** 가정통신문 게시판 (알림마당 → 가정통신문) */
const NOTICE_BOARD_URL = 'https://kwanyang-m.goeay.kr/kwanyang-m/na/ntt/selectNttList.do'
const NOTICE_BOARD_QUERY = 'bbsId=1530&mi=3967'
/** 목록에서 읽어 볼 페이지 수 */
const NOTICE_PAGES = 2
/** 정기시험·수행평가 관련 글만 골라내는 제목 규칙 */
const NOTICE_TITLE_RE =
  /(정기시험|지필|중간고사|기말고사|수행평가|시험\s*안내|모의고사|학력평가|평가\s*계획)/
/** 최근 몇 달치만 남길지 (오래된 시험 안내는 화면에서도 쓰지 않습니다) */
const NOTICE_MAX_MONTHS = 12

/** 오늘 기준 앞뒤 범위 (KST) */
const DAYS_BACK = 7
const DAYS_AHEAD = 120

const TIMEOUT_MS = 20000
const RETRIES = 3
const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const schedulePath = resolve(root, 'public/schedule.json')

/* ------------------------------------------------------------------ */
/* 날짜 유틸 (KST 기준, UTC 연산으로 시간대 흔들림 방지)               */
/* ------------------------------------------------------------------ */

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

function kstDateString(date) {
  const { year, month, day } = kstParts(date)
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
}

function isoToUtc(iso) {
  return new Date(`${iso}T00:00:00Z`)
}

function addDaysIso(iso, days) {
  const next = isoToUtc(iso)
  next.setUTCDate(next.getUTCDate() + days)
  return next.toISOString().slice(0, 10)
}

function daysBetweenIso(from, to) {
  return Math.round((isoToUtc(to).getTime() - isoToUtc(from).getTime()) / 86_400_000)
}

function compact(iso) {
  return iso.replace(/-/g, '')
}

function isoFromCompact(value) {
  const text = String(value ?? '').replace(/[^0-9]/g, '')
  if (!/^\d{8}$/.test(text)) return null
  return `${text.slice(0, 4)}-${text.slice(4, 6)}-${text.slice(6, 8)}`
}

const sleep = (ms) => new Promise((done) => setTimeout(done, ms))

async function readJson(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'))
  } catch {
    return null
  }
}

/** 재시도를 붙인 fetch (타임아웃 포함) */
async function fetchText(url, { timeout = TIMEOUT_MS } = {}) {
  let lastError
  for (let attempt = 0; attempt <= RETRIES; attempt += 1) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(timeout),
        headers: {
          'user-agent': USER_AGENT,
          accept: 'text/html,application/json;q=0.9,*/*;q=0.8',
          'accept-language': 'ko-KR,ko;q=0.9',
        },
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return await response.text()
    } catch (error) {
      lastError = error
      if (attempt < RETRIES) await sleep(500 * (attempt + 1))
    }
  }
  throw lastError instanceof Error ? lastError : new Error('요청에 실패했습니다.')
}

/* ------------------------------------------------------------------ */
/* 1) NEIS 학사일정                                                    */
/* ------------------------------------------------------------------ */

/** 학사일정 분류 — 화면 배지·정렬에 씁니다. */
function categorize(name, dayType) {
  if (/방학/.test(name)) return 'vacation'
  if (/(입학식|개학식|시업식|종업식|졸업식|수료식)/.test(name)) return 'ceremony'
  if (/(재량휴업|공휴일|대체공휴일|임시공휴일|휴업일|節|절)/.test(name) || dayType === '공휴일') return 'holiday'
  if (/(정기시험|지필|중간고사|기말고사|고사)/.test(name)) return 'exam'
  return 'event'
}

/** 매주 반복되는 잡음 — 저장하지 않습니다. */
function isNoise(name) {
  return !name || /^토요휴업일$/.test(name) || /^토요일$/.test(name)
}

function gradesOf(row) {
  const grades = []
  if (row.ONE_GRADE_EVENT_YN === 'Y') grades.push(1)
  if (row.TW_GRADE_EVENT_YN === 'Y') grades.push(2)
  if (row.THREE_GRADE_EVENT_YN === 'Y') grades.push(3)
  return grades.length === 3 ? [] : grades
}

async function fetchNeisPage(from, to) {
  const url = new URL(SCHEDULE_ENDPOINT)
  url.searchParams.set('Type', 'json')
  url.searchParams.set('pIndex', '1')
  url.searchParams.set('pSize', '100')
  url.searchParams.set('ATPT_OFCDC_SC_CODE', OFFICE_CODE)
  url.searchParams.set('SD_SCHUL_CODE', SCHOOL_CODE)
  url.searchParams.set('AA_FROM_YMD', compact(from))
  url.searchParams.set('AA_TO_YMD', compact(to))

  const text = await fetchText(url.toString())
  let body
  try {
    body = JSON.parse(text)
  } catch {
    throw new Error('NEIS 응답을 해석하지 못했습니다.')
  }

  const block = body?.SchoolSchedule
  const result = block?.[0]?.head?.[1]?.RESULT ?? body?.RESULT
  if (result?.CODE === 'INFO-200') return []
  if (result?.CODE && result.CODE !== 'INFO-000') {
    throw new Error(result.MESSAGE || `NEIS 오류 (${result.CODE})`)
  }

  const total = Number(block?.[0]?.head?.[0]?.list_total_count)
  const rawRows = block?.[1]?.row
  const rows = Array.isArray(rawRows) ? rawRows : rawRows ? [rawRows] : []
  return { rows, total: Number.isFinite(total) ? total : null }
}

/**
 * NEIS Open API 는 KEY 없이 호출하면 한 번에 5건까지만 돌려줍니다.
 * 응답이 잘렸으면(list_total_count > 받은 건수) 기간을 반으로 나눠 다시 받습니다.
 */
async function fetchNeisRange(from, to) {
  const page = await fetchNeisPage(from, to)
  const { rows, total } = Array.isArray(page) ? { rows: page, total: null } : page
  if (total !== null && total > rows.length && from !== to) {
    const middle = addDaysIso(from, Math.floor(daysBetweenIso(from, to) / 2))
    const left = await fetchNeisRange(from, middle)
    await sleep(150)
    const right = await fetchNeisRange(addDaysIso(middle, 1), to)
    return [...left, ...right]
  }
  // 5건 제한에 걸린 채 하루 단위까지 왔으면 그대로 씁니다.
  return rows
}

/**
 * 같은 이름이 이어지는 날(방학·단기 행사)을 하나로 묶습니다.
 * 방학 중간에 공휴일 항목이 끼어 있어도 같은 이름끼리 이어 붙입니다.
 */
function mergeConsecutive(events) {
  const groups = new Map()
  for (const event of events) {
    const key = `${event.name}|${event.category}|${event.grades.join(',')}`
    const list = groups.get(key) ?? []
    list.push(event)
    groups.set(key, list)
  }

  const merged = []
  for (const list of groups.values()) {
    list.sort((a, b) => a.date.localeCompare(b.date))
    let current = null
    for (const event of list) {
      if (current) {
        const gap = daysBetweenIso(current.endDate, event.date)
        // 주말은 반복 항목이 없어 비어 있을 수 있으므로 3일까지 이어 붙입니다.
        if (gap >= 1 && gap <= 3) {
          current.endDate = event.date
          current.days = daysBetweenIso(current.date, current.endDate) + 1
          continue
        }
      }
      current = { ...event, endDate: event.date, days: 1 }
      merged.push(current)
    }
  }
  return merged
}

/** 방학 기간 안에 들어가는 공휴일 표시는 소음이라 뺍니다. */
function dropHolidaysInsideVacation(events) {
  const vacations = events.filter((event) => event.category === 'vacation')
  return events.filter((event) => {
    if (event.category !== 'holiday') return true
    return !vacations.some((vacation) => event.date >= vacation.date && event.date <= vacation.endDate)
  })
}

function buildEvents(rows) {
  const collected = []
  const seen = new Set()
  for (const row of rows) {
    const name = String(row.EVENT_NM ?? '').trim()
    if (isNoise(name)) continue
    const date = isoFromCompact(row.AA_YMD)
    if (!date) continue
    const grades = gradesOf(row)
    const key = `${date}#${name}#${grades.join(',')}`
    if (seen.has(key)) continue
    seen.add(key)
    const detail = String(row.EVENT_CNTNT ?? '').trim()
    collected.push({
      date,
      name,
      category: categorize(name, String(row.SBTR_DD_SC_NM ?? '').trim()),
      ...(detail ? { detail } : {}),
      grades,
    })
  }
  const merged = mergeConsecutive(collected)
  return dropHolidaysInsideVacation(merged).sort((a, b) => a.date.localeCompare(b.date))
}

async function collectEvents(from, to) {
  const rows = await fetchNeisRange(from, to)
  const events = buildEvents(rows)
  return { events, rawCount: rows.length }
}

/* ------------------------------------------------------------------ */
/* 2) 관양중 홈페이지 가정통신문                                        */
/* ------------------------------------------------------------------ */

function decodeEntities(text) {
  return String(text)
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

function stripTags(html) {
  return decodeEntities(String(html).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim()
}

/** 목록 HTML 의 <tr> 하나에서 글 번호·제목·등록일·상세 링크를 뽑습니다. */
function parseNoticeRows(html) {
  const rows = []
  const trRe = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi
  let match
  while ((match = trRe.exec(html)) !== null) {
    const tr = match[1]
    const noMatch = tr.match(/<td[^>]*class="[^"]*BD_tm_none[^"]*"[^>]*>\s*(\d+)\s*<\/td>/i)
    const linkMatch = tr.match(
      /<a\b[^>]*data-id="(\d+)"[^>]*class="[^"]*nttInfoBtn[^"]*"[^>]*>([\s\S]*?)<\/a>/i,
    )
    if (!noMatch || !linkMatch) continue
    const title = stripTags(linkMatch[2])
    if (!title) continue
    const dates = [...tr.matchAll(/(\d{4})\.(\d{2})\.(\d{2})/g)]
    const postedAt = dates.length > 0 ? `${dates[0][1]}-${dates[0][2]}-${dates[0][3]}` : null
    rows.push({ no: Number(noMatch[1]), nttSn: linkMatch[1], title, postedAt })
  }
  return rows
}

/** 제목에서 학년을 읽습니다. 예) 「1,2학년」 → [1,2] */
function gradesFromTitle(title) {
  const grades = new Set()
  for (const hit of title.matchAll(/([0-9](?:\s*,\s*[0-9])*)\s*학년/g)) {
    for (const value of hit[1].split(',')) {
      const grade = Number(value.trim())
      if (grade >= 1 && grade <= 3) grades.add(grade)
    }
  }
  return [...grades].sort()
}

function noticeKind(title) {
  if (/(수행평가|평가\s*계획)/.test(title)) return { kind: 'assessment', kindLabel: '수행평가' }
  return { kind: 'exam', kindLabel: '정기시험' }
}

function isRecent(postedAt, todayIso) {
  if (!postedAt) return true
  return daysBetweenIso(postedAt, todayIso) <= NOTICE_MAX_MONTHS * 31 && postedAt <= todayIso
}

async function collectNotices(todayIso) {
  const collected = []
  const failedPages = []
  for (let page = 1; page <= NOTICE_PAGES; page += 1) {
    const url = `${NOTICE_BOARD_URL}?${NOTICE_BOARD_QUERY}&currPage=${page}`
    try {
      const html = await fetchText(url)
      collected.push(...parseNoticeRows(html))
    } catch (error) {
      failedPages.push(`${page}페이지: ${error instanceof Error ? error.message : error}`)
    }
    if (page < NOTICE_PAGES) await sleep(300)
  }

  const byKey = new Map()
  for (const row of collected) {
    if (!NOTICE_TITLE_RE.test(row.title)) continue
    if (!isRecent(row.postedAt, todayIso)) continue
    const { kind, kindLabel } = noticeKind(row.title)
    const grades = gradesFromTitle(row.title)
    byKey.set(row.nttSn, {
      no: row.no,
      title: row.title,
      postedAt: row.postedAt,
      nttSn: row.nttSn,
      url: `https://kwanyang-m.goeay.kr/kwanyang-m/na/ntt/selectNttInfo.do?mi=3967&bbsId=1530&nttSn=${row.nttSn}`,
      kind,
      kindLabel,
      grades,
      listUrl: `${NOTICE_BOARD_URL}?${NOTICE_BOARD_QUERY}`,
    })
  }

  const notices = [...byKey.values()].sort(
    (a, b) => (b.postedAt ?? '').localeCompare(a.postedAt ?? '') || b.no - a.no,
  )
  return { notices, failedPages, scraped: collected.length }
}

/* ------------------------------------------------------------------ */

/**
 * 학사일정·가정통신문을 받아 `public/schedule.json` 을 갱신합니다.
 * 매일 도는 `scripts/fetch-meals.mjs` 가 이 함수를 함께 호출합니다.
 * @returns {Promise<boolean>} 파일을 썼으면 true
 */
export async function updateSchedule() {
  const now = new Date()
  const todayIso = kstDateString(now)
  const from = addDaysIso(todayIso, -DAYS_BACK)
  const to = addDaysIso(todayIso, DAYS_AHEAD)
  const existing = await readJson(schedulePath)
  const warnings = []
  let events = null
  let notices = null

  try {
    const result = await collectEvents(from, to)
    events = result.events
    console.log(
      `[fetch-schedule] NEIS 학사일정 ${result.rawCount}건 수신 → ${events.length}건 정리 (${from} ~ ${to})`,
    )
  } catch (error) {
    warnings.push(`NEIS 학사일정: ${error instanceof Error ? error.message : error}`)
    console.warn(`[fetch-schedule] NEIS 학사일정 조회 실패 — 기존 값을 유지합니다. (${warnings.at(-1)})`)
  }

  try {
    const result = await collectNotices(todayIso)
    if (result.notices.length === 0 && result.scraped === 0) {
      throw new Error('가정통신문 목록을 읽지 못했습니다.')
    }
    notices = result.notices
    if (result.failedPages.length > 0) {
      warnings.push(`가정통신문 일부 페이지 실패 — ${result.failedPages.join(' / ')}`)
    }
    console.log(
      `[fetch-schedule] 가정통신문 ${result.scraped}건 확인 → 시험·평가 안내 ${notices.length}건`,
    )
    for (const notice of notices) console.log(`  · ${notice.no} ${notice.title} (${notice.postedAt})`)
  } catch (error) {
    warnings.push(`가정통신문: ${error instanceof Error ? error.message : error}`)
    console.warn(`[fetch-schedule] 가정통신문 조회 실패 — 기존 값을 유지합니다. (${warnings.at(-1)})`)
  }

  const previousEvents = Array.isArray(existing?.events) ? existing.events : null
  const previousNotices = Array.isArray(existing?.notices) ? existing.notices : null

  const finalEvents = events ?? previousEvents
  const finalNotices = notices ?? previousNotices

  if (!finalEvents && !finalNotices) {
    console.error('[fetch-schedule] 학사일정·가정통신문 모두 받지 못했고 기존 파일도 없습니다.')
    return false
  }

  const payload = {
    ok: true,
    source: {
      events: events ? 'neis' : 'cache',
      notices: notices ? 'homepage' : 'cache',
    },
    school: { name: SCHOOL_NAME, office: OFFICE_NAME, schoolCode: SCHOOL_CODE },
    from,
    to,
    academicYear: kstParts(now).month >= 3 ? kstParts(now).year : kstParts(now).year - 1,
    fetchedAt: now.toISOString(),
    ...(warnings.length > 0 ? { warnings } : {}),
    events: finalEvents ?? [],
    notices: finalNotices ?? [],
  }

  await mkdir(dirname(schedulePath), { recursive: true })
  await writeFile(schedulePath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8')
  console.log(
    `[fetch-schedule] 저장 완료 → public/schedule.json (학사일정 ${payload.events.length}건 · 시험 안내 ${payload.notices.length}건)`,
  )
  return true
}

/* 직접 실행할 때만 동작합니다. (`node scripts/fetch-schedule.mjs`) */
const isDirectRun = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)
if (isDirectRun) {
  updateSchedule()
    .then((ok) => {
      if (!ok) process.exitCode = 1
    })
    .catch((error) => {
      console.error(`[fetch-schedule] 실패: ${error instanceof Error ? error.stack : error}`)
      process.exitCode = 1
    })
}
