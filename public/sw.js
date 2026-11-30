/* 관양중학교 스마트 학교생활 도우미 - 가벼운 앱 셸 캐시 서비스워커 */
/* GitHub Pages 하위 경로(/gwanyang-helper/)에서도 동작하도록 상대 경로를 씁니다. */
const CACHE = 'gwanyang-helper-v11'
const SHELL = ['./', './manifest.json', './icons/icon-192.png', './icons/icon-512.png']

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch(() => undefined),
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return
  // 다른 경로(예: 상위 사이트)의 요청은 건드리지 않습니다.
  if (!url.pathname.startsWith(new URL(self.registration.scope).pathname)) return

  // 문서 요청: 네트워크 우선, 실패 시 캐시된 앱 셸
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone()
          caches.open(CACHE).then((cache) => cache.put('./', copy))
          return res
        })
        .catch(() => caches.match('./').then((res) => res || Response.error())),
    )
    return
  }

  // 급식 식단(meals.json)·시간표(timetable.json)·학사일정(schedule.json)은 매일 갱신되므로
  // 캐시를 거치지 않고 네트워크에서 바로 받아옵니다.
  if (
    url.pathname.endsWith('/meals.json') ||
    url.pathname.endsWith('/timetable.json') ||
    url.pathname.endsWith('/schedule.json')
  )
    return

  // 정적 자산: 캐시 우선
  event.respondWith(
    caches.match(req).then(
      (cached) =>
        cached ||
        fetch(req).then((res) => {
          if (res.ok && res.type === 'basic') {
            const copy = res.clone()
            caches.open(CACHE).then((cache) => cache.put(req, copy))
          }
          return res
        }),
    ),
  )
})

// 수행평가 D-Day 알림을 누르면 앱(수행평가 탭)으로 이동합니다.
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const target = (event.notification.data && event.notification.data.url) || './'
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.navigate?.(target)
          return client.focus()
        }
      }
      return self.clients.openWindow(target)
    }),
  )
})
