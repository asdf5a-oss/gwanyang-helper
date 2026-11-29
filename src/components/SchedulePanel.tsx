import { useEffect, useMemo, useState } from 'react'
import { classNames, formatDate, todayISO } from '../lib/utils'
import {
  categoryStyle,
  eventDday,
  eventPeriodLabel,
  examNotices,
  gradesLabel,
  kstDateOf,
  loadSchedule,
  monthDay,
  recentEvents,
  upcomingEvents,
  type ScheduleData,
  type ScheduleEvent,
} from '../lib/schedule'
import { IconCalendar, IconInfo, IconLink } from './icons'

function DdayChip({ event }: { event: ScheduleEvent }) {
  const { label, tone } = eventDday(event)
  if (!label) return null
  const color =
    tone === 'today'
      ? 'bg-rose-600 text-white'
      : tone === 'soon'
        ? 'bg-ginkgo-400 text-forest-900'
        : tone === 'past'
          ? 'bg-slate-100 text-slate-400'
          : 'bg-mint-200 text-forest-700'
  return (
    <span className={classNames('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold leading-none', color)}>
      {label}
    </span>
  )
}

/**
 * NEIS 학사일정(방학·개학식·종업식·졸업식·공휴일)과
 * 관양중 홈페이지 가정통신문(정기시험·수행평가 안내)을 자동으로 모아 보여 줍니다.
 * 데이터는 매일 아침 `scripts/fetch-schedule.mjs` 가 `public/schedule.json` 으로 갱신합니다.
 */
export function SchedulePanel({ myGrade }: { myGrade: number | null }) {
  const [data, setData] = useState<ScheduleData | null>(null)
  const [loading, setLoading] = useState(true)
  const [showAllEvents, setShowAllEvents] = useState(false)

  useEffect(() => {
    let alive = true
    void loadSchedule().then((payload) => {
      if (!alive) return
      setData(payload)
      setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [])

  const today = todayISO()
  const events = useMemo(() => upcomingEvents(data, today, myGrade), [data, today, myGrade])
  const past = useMemo(() => recentEvents(data, today, myGrade), [data, today, myGrade])
  const notices = useMemo(() => examNotices(data, myGrade), [data, myGrade])
  const shown = showAllEvents ? events : events.slice(0, 4)

  if (loading) {
    return (
      <section className="rounded-2xl bg-white p-4 shadow-card ring-1 ring-slate-100">
        <div className="h-5 w-40 animate-pulse rounded bg-slate-100" />
        <div className="mt-3 space-y-2">
          {[0, 1, 2].map((key) => (
            <div key={key} className="h-11 animate-pulse rounded-xl bg-slate-50" />
          ))}
        </div>
      </section>
    )
  }

  if (!data) {
    return (
      <section className="rounded-2xl border border-dashed border-slate-200 bg-white/70 p-4 text-[12px] leading-relaxed text-slate-500">
        학사일정을 아직 불러오지 못했어요. 학교 홈페이지 가정통신문은{' '}
        <a
          href="https://kwanyang-m.goeay.kr/kwanyang-m/na/ntt/selectNttList.do?bbsId=1530&mi=3967"
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-forest-700 underline decoration-forest-200 underline-offset-2"
        >
          여기
        </a>
        에서 볼 수 있어요.
      </section>
    )
  }

  return (
    <section className="relative overflow-hidden rounded-2xl bg-white p-4 shadow-card ring-1 ring-slate-100">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-forest-500 via-mint-200 to-transparent" />

      {/* 헤더 */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.08em] text-forest-600">
            <IconCalendar width={12} height={12} />
            자동 연동 · 학사일정 · 가정통신문
          </p>
          <h2 className="mt-1 text-[15.5px] font-bold leading-snug text-forest-900">
            다가오는 학교 일정
          </h2>
        </div>
        <span className="rounded-full bg-slate-50 px-2 py-1 text-[10px] font-semibold text-slate-500">
          {data.source.events === 'neis' ? 'NEIS' : '저장본'} 기준
        </span>
      </div>

      {/* 다가오는 학사일정 */}
      {shown.length === 0 ? (
        <p className="mt-3 rounded-xl bg-slate-50 px-3 py-3 text-[11.5px] leading-relaxed text-slate-500">
          앞으로 등록된 학사일정이 아직 없어요. 방학·개학 일정은 학교 공지가 나오면 자동으로 채워집니다.
        </p>
      ) : (
        <ul className="mt-2.5 space-y-1.5">
          {shown.map((event) => {
            const style = categoryStyle(event.category)
            return (
              <li
                key={`${event.date}-${event.name}-${event.grades.join(',')}`}
                className="rounded-xl bg-slate-50/80 px-2.5 py-2 ring-1 ring-slate-100"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[12.5px]">{style.emoji}</span>
                  <span className="text-[13px] font-bold text-forest-900">{event.name}</span>
                  <span
                    className={classNames(
                      'rounded-full px-1.5 py-0.5 text-[9.5px] font-bold leading-none',
                      style.badge,
                    )}
                  >
                    {style.label}
                  </span>
                  {event.grades.length > 0 && event.grades.length < 3 && (
                    <span className="rounded-full bg-white px-1.5 py-0.5 text-[9.5px] font-semibold leading-none text-slate-500 ring-1 ring-slate-200">
                      {gradesLabel(event.grades)}
                    </span>
                  )}
                  <span className="ml-auto">
                    <DdayChip event={event} />
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                  {eventPeriodLabel(event)}
                  {event.detail ? ` · ${event.detail}` : ''}
                </p>
              </li>
            )
          })}
        </ul>
      )}

      {events.length > 4 && (
        <button
          onClick={() => setShowAllEvents((prev) => !prev)}
          className="mt-2 w-full rounded-lg py-1 text-[11px] font-semibold text-forest-600 hover:underline"
        >
          {showAllEvents ? '접기' : `학사일정 ${events.length - 4}건 더 보기`}
        </button>
      )}

      {past.length > 0 && (
        <p className="mt-2 text-[10.5px] leading-relaxed text-slate-400">
          지난 일정: {past.map((event) => `${monthDay(event.date)} ${event.name}`).join(' · ')}
        </p>
      )}

      {/* 정기시험·수행평가 가정통신문 */}
      <div className="mt-3.5 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <p className="text-[12px] font-bold text-forest-900">📝 시험 · 평가 가정통신문</p>
          <span className="text-[10px] font-semibold text-slate-400">
            {data.source.notices === 'homepage' ? '홈페이지 자동 수집' : '저장본'}
          </span>
        </div>

        {notices.length === 0 ? (
          <p className="mt-1.5 rounded-xl bg-slate-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-slate-500">
            최근 시험·평가 안내 가정통신문이 없어요. 새 공지가 올라오면 다음 날 아침 자동으로
            표시됩니다.
          </p>
        ) : (
          <ul className="mt-1.5 space-y-1.5">
            {notices.map((notice) => (
              <li key={notice.nttSn}>
                <a
                  href={notice.url}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-start gap-2 rounded-xl bg-white px-2.5 py-2 ring-1 ring-slate-200/80 transition hover:bg-forest-50/60 hover:ring-forest-200"
                >
                  <span
                    className={classNames(
                      'mt-0.5 shrink-0 rounded-full px-1.5 py-0.5 text-[9.5px] font-bold leading-none',
                      notice.kind === 'assessment'
                        ? 'bg-ginkgo-100 text-ginkgo-700'
                        : 'bg-rose-100 text-rose-700',
                    )}
                  >
                    {notice.kindLabel}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[12.5px] font-semibold leading-snug text-forest-900 group-hover:underline">
                      {notice.title}
                    </span>
                    <span className="mt-0.5 block text-[10.5px] text-slate-400">
                      {notice.no}번
                      {notice.postedAt ? ` · ${notice.postedAt.replace(/-/g, '.')} 등록` : ''}
                      {notice.grades.length > 0 ? ` · ${gradesLabel(notice.grades)}` : ''}
                    </span>
                  </span>
                  <IconLink width={13} height={13} className="mt-1 shrink-0 text-slate-300 group-hover:text-forest-600" />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 출처 · 갱신 */}
      <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] leading-relaxed text-slate-400">
        <IconInfo width={11} height={11} className="shrink-0" />
        <span>
          {formatDate(kstDateOf(data.fetchedAt))} 갱신 · NEIS 학사일정(중간·기말고사는 없음) +
          가정통신문. 방학은 NEIS에 등록된 마지막 날까지 표시합니다.
        </span>
      </p>
      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] font-semibold text-slate-400">
        <a
          href="https://kwanyang-m.goeay.kr/kwanyang-m/na/ntt/selectNttList.do?bbsId=1530&mi=3967"
          target="_blank"
          rel="noreferrer"
          className="hover:text-forest-700 hover:underline"
        >
          관양중 가정통신문 전체 보기 →
        </a>
        <span className="text-slate-300">|</span>
        <span>기간 {monthDay(data.from)} ~ {monthDay(data.to)}</span>
      </p>
    </section>
  )
}
