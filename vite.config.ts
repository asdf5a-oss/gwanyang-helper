import type { IncomingMessage, ServerResponse } from 'node:http'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { fetchMeals, kstToday, NeisError } from './api/_neis'

/**
 * 개발 서버·프리뷰 서버에서도 `/api/meals` 를 그대로 쓸 수 있게 해 주는 프록시.
 * 배포(Vercel)에서는 같은 경로를 `api/meals.ts` Serverless Function 이 처리합니다.
 */
async function respondMeals(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (req.method && req.method !== 'GET' && req.method !== 'HEAD') {
    res.statusCode = 405
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.end(JSON.stringify({ ok: false, error: 'GET 요청만 지원합니다.' }))
    return
  }

  const url = new URL(req.url ?? '/api/meals', 'http://localhost')
  const from = url.searchParams.get('from') ?? kstToday()
  const to = url.searchParams.get('to') ?? from

  try {
    const payload = await fetchMeals(from, to)
    res.statusCode = 200
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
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

function neisMealsProxy(): Plugin {
  const handler = (req: IncomingMessage, res: ServerResponse) => {
    void respondMeals(req, res)
  }
  return {
    name: 'gwanyang-neis-meals-proxy',
    configureServer(server) {
      server.middlewares.use('/api/meals', handler)
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/meals', handler)
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), neisMealsProxy()],
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: 4173,
  },
})
