import { useEffect, useMemo, useState } from 'react'
import { GRADES, type Grade } from '../lib/types'
import { classNames, todayISO, WEEKDAYS, daysUntil, parseDate } from '../lib/utils'
import {
  downloadFinalsICS,
  finalsDday,
  finalsFor,
  isExamSubject,
  lastExamDate,
  firstExamDate,
  slotOfSubject,
  subjectsOnDay,
} from '../lib/finals'
import { Badge, Button, Chip } from './ui'
import { IconCalendar, IconDownload, IconInfo, IconLink } from './icons'

function shortDate(iso: string): string {
  const date = parseDate(iso)
  return `${date.getMonth() + 1}/${date.getDate()}`
}

function weekdayOf(iso: string): string {
  return WEEKDAYS[parseDate(iso).getDay()]
}

/** 날짜 한 칸의 D-day — 12/14 → D-16 */
function DayDday({ iso }: { iso: string }) {
  const diff = daysUntil(iso)
  if (diff < 0) return <span className="text-[9.5px] font-semibold text-slate-300">지남</span>
  const tone =
    diff === 0
      ? 'bg-rose-600 text-white'
      : diff <= 3
        ? 'bg-rose-100 text-rose-700'
        : diff <= 7
          ? 'bg-ginkgo-100 text-ginkgo-700'
          : 'bg-mint-200 text-forest-700'
  return (
    <span className={classNames('mt-0.5 inline-block rounded-full px-1.5 py-0.5 text-[9.5px] font-bold leading-none', tone)}>
      {diff === 0 ? '오늘' : `D-${diff}`}
    </span>
  )
}

/**
 * 2026학년도 2학기 2차 정기시험(기말고사) 일정 · 시험 시간표 · 시험 범위.
 * - 학생: 내 학년 것만 (locked)
 * - 선생님·관리자·게스트: 1·2·3학년 전환
 */
export function FinalsPanel({ myGrade, locked }: { myGrade: Grade; locked: boolean }) {
  const [pickedGrade, setPickedGrade] = useState<Grade>(myGrade)
  const today = todayISO()

  useEffect(() => {
    setPickedGrade(myGrade)
  }, [myGrade])

  /** 학생은 로그인한 학년만 — 학년 전환 버튼이 없으므로 상태와 무관하게 내 학년을 씁니다. */
  const grade: Grade = locked ? myGrade : pickedGrade

  const finals = useMemo(() => finalsFor(grade), [grade])
  const dday = useMemo(() => finalsDday(grade, today), [grade, today])
  const finished = dday.tone === 'closed'
  const examSubjectCount = finals.scopes.length

  return (
    <section
      className={classNames(
        'relative overflow-hidden rounded-2xl bg-white p-4 shadow-card ring-1 ring-slate-100',
        finished && 'opacity-[0.86]',
      )}
    >
      {/* 상단 골드 라인 — 기말고사 카드임을 한눈에 */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-ginkgo-400 via-ginkgo-200 to-transparent" />

      {/* 헤더 */}
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.08em] text-ginkgo-700">
            📝 2학기 기말고사 · 2차 정기시험
          </p>
          <h2 className="mt-1 text-[15.5px] font-bold leading-snug text-forest-900">
            {grade}학년 시험 일정 · 시간표 · 범위
          </h2>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-slate-500">
            {shortDate(firstExamDate(grade))}({weekdayOf(firstExamDate(grade))}) ~{' '}
            {shortDate(lastExamDate(grade))}({weekdayOf(lastExamDate(grade))}) · 과목 {examSubjectCount}개
          </p>
        </div>

        <div className="flex flex-col items-end gap-1">
          <span
            className={classNames(
              'rounded-full px-3 py-1.5 text-[12.5px] font-extrabold leading-none',
              dday.tone === 'urgent'
                ? 'bg-rose-600 text-white'
                : dday.tone === 'soon'
                  ? 'bg-ginkgo-400 text-forest-900'
                  : dday.tone === 'closed'
                    ? 'bg-slate-200 text-slate-500'
                    : 'bg-mint-200 text-forest-700',
            )}
          >
            {dday.label}
          </span>
          <span className="text-[10.5px] text-slate-400">{dday.caption}</span>
        </div>
      </div>

      {/* 학년 전환 — 학생에게는 보이지 않음 */}
      {!locked ? (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {GRADES.map((value) => (
            <Chip key={value} active={grade === value} onClick={() => setPickedGrade(value)}>
              {value}학년
            </Chip>
          ))}
          <span className="ml-auto text-[10.5px] text-slate-400">선생님·관리자 모드 · 전체 학년</span>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <Badge tone="brand">{grade}학년 전용</Badge>
          <span className="text-[10.5px] text-slate-400">우리 학년 기말고사만 보여 드려요.</span>
        </div>
      )}

      {finished && (
        <p className="mt-2.5 flex items-start gap-1.5 rounded-xl bg-slate-50 px-2.5 py-2 text-[11.5px] leading-relaxed text-slate-500">
          <IconInfo width={13} height={13} className="mt-0.5 shrink-0" />
          {grade}학년 2차 정기시험은 {shortDate(firstExamDate(grade))}~{shortDate(lastExamDate(grade))}에
          시행이 끝났어요. 기록으로 남겨 둡니다.
        </p>
      )}

      {/* 시험 시간표 */}
      <div className="mt-3.5">
        <p className="text-[12px] font-bold text-forest-900">🕘 시험 시간표</p>
        <div className="mt-1.5 overflow-x-auto">
          <table className="w-full min-w-[330px] border-separate border-spacing-0 text-[11.5px]">
            <thead>
              <tr>
                <th className="w-11 rounded-l-xl bg-forest-800 py-1.5 text-[10px] font-semibold text-mint-100/90">
                  교시
                </th>
                {finals.days.map((day, index) => (
                  <th
                    key={day.date}
                    className={classNames(
                      'bg-forest-800 px-1 py-1.5 text-center align-middle text-[10.5px] font-semibold text-white',
                      index === finals.days.length - 1 && 'rounded-r-xl',
                    )}
                  >
                    <span className="block">
                      {shortDate(day.date)}({weekdayOf(day.date)})
                    </span>
                    <DayDday iso={day.date} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 3 }, (_, index) => (
                <tr key={index}>
                  <th className="rounded-l-lg bg-slate-50 py-1.5 text-[10.5px] font-bold text-slate-500">
                    {index + 1}교시
                  </th>
                  {finals.days.map((day, dayIndex) => {
                    const label = day.periods[index] ?? '—'
                    const isExam = isExamSubject(label)
                    return (
                      <td
                        key={`${day.date}-${index}`}
                        className={classNames(
                          'p-0.5',
                          dayIndex === finals.days.length - 1 && 'rounded-r-lg',
                        )}
                      >
                        <div
                          className={classNames(
                            'rounded-lg px-1 py-2 text-center text-[11.5px] leading-tight',
                            isExam
                              ? 'bg-mint-100 font-bold text-forest-900 ring-1 ring-forest-200'
                              : 'bg-slate-50 font-medium text-slate-400',
                          )}
                        >
                          {label}
                        </div>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-1.5 text-[10.5px] leading-relaxed text-slate-400">
          초록 칸만 시험 과목이에요. 1교시는 자기주도학습(시험 아님)입니다.
        </p>
      </div>

      {/* 요일별 시험 과목 요약 */}
      <div className="mt-2.5 grid gap-1.5">
        {finals.days.map((day) => (
          <div
            key={day.date}
            className="flex items-center gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 text-[11.5px]"
          >
            <span className="w-[86px] shrink-0 font-bold text-forest-800">
              {shortDate(day.date)}({weekdayOf(day.date)})
            </span>
            <span className="min-w-0 flex-1 text-slate-600">{subjectsOnDay(day).join(' · ')}</span>
            {daysUntil(day.date) === 0 && (
              <span className="shrink-0 rounded-full bg-rose-600 px-1.5 py-0.5 text-[9.5px] font-bold text-white">
                오늘
              </span>
            )}
          </div>
        ))}
      </div>

      {/* 시험 범위 */}
      <div className="mt-3.5">
        <p className="text-[12px] font-bold text-forest-900">📚 과목별 시험 범위</p>
        <div className="mt-1.5 space-y-1.5">
          {finals.scopes.map((row) => {
            const slot = slotOfSubject(grade, row.subject)
            return (
              <div
                key={row.subject}
                className="rounded-xl bg-white px-2.5 py-2 ring-1 ring-slate-200/80"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge tone="mint">{row.subject}</Badge>
                  {slot && <span className="text-[10.5px] font-semibold text-slate-400">{slot}</span>}
                </div>
                <p className="mt-1.5 whitespace-pre-line text-[12px] leading-relaxed text-forest-900/85">
                  {row.scope}
                </p>
              </div>
            )
          })}
        </div>
      </div>

      {/* 캘린더 추가 · 출처 */}
      <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
        {!finished && (
          <Button
            variant="soft"
            size="sm"
            onClick={() => downloadFinalsICS(grade, today)}
            className="grow justify-center sm:grow-0"
          >
            <IconCalendar width={14} height={14} />
            📅 폰 캘린더에 시험 일정 추가 (.ics)
          </Button>
        )}
        <a
          href={finals.notice.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-2 text-[11.5px] font-semibold text-forest-700 ring-1 ring-slate-200 transition hover:bg-forest-50"
        >
          <IconLink width={13} height={13} />
          가정통신문 원문
          <span className="text-slate-400">({finals.notice.no}번)</span>
        </a>
      </div>

      <p className="mt-1.5 flex items-start gap-1 text-[10px] leading-relaxed text-slate-400">
        <IconDownload width={11} height={11} className="mt-0.5 shrink-0" />
        {finals.notice.title} / {finals.notice.postedAt.replace(/-/g, '.')} 등록 · 학교 가정통신문 표를 그대로
        옮겼습니다.
      </p>
    </section>
  )
}
