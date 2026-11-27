/**
 * GET /api/meals?from=2026-11-23&to=2026-11-27
 *
 * Vercel Serverless Function — 관양중학교 NEIS 급식 식단을 대신 조회해 JSON 으로 돌려줍니다.
 * 브라우저에서 NEIS 를 직접 호출하면 CORS 로 막히기 때문에 이 프록시를 거칩니다.
 * (로컬 `npm run dev` · `npm run preview` 에서는 vite.config.ts 의 같은 경로 미들웨어가 처리합니다.)
 */
import type { IncomingMessage, ServerResponse } from 'node:http'
import { fetchMeals, kstToday, NeisError } from './_neis'

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405
    res.setHeader('Allow', 'GET, HEAD')
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ ok: false, error: 'GET 요청만 지원합니다.' }))
    return
  }

  const url = new URL(req.url ?? '/api/meals', 'http://localhost')
  const from = url.searchParams.get('from') ?? kstToday()
  const to = url.searchParams.get('to') ?? from

  try {
    const payload = await fetchMeals(from, to, process.env.NEIS_API_KEY)
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    // 급식 식단은 하루에 몇 번만 바뀌므로 CDN 캐시를 길게 두고, 오류는 캐시하지 않습니다.
    res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=86400')
    res.end(JSON.stringify(payload))
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'NEIS 급식 정보를 불러오지 못했습니다.'
    res.statusCode = error instanceof NeisError ? error.status : 502
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    res.end(JSON.stringify({ ok: false, error: message }))
  }
}
