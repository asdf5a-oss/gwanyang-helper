import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth, type StudentProfile } from '../lib/auth'
import { deleteAssessment, listAssessments, saveAssessment } from '../lib/db'
import { fileSummary, uploadFile } from '../lib/files'
import {
  GRADES,
  type Assessment,
  type Attachment,
  type Grade,
} from '../lib/types'
import { classNames, ddayInfo, formatPeriod, todayISO, todayLabel } from '../lib/utils'
import {
  classNumbersOf,
  defaultWeekIndex,
  dayIndex,
  formatWeekRange,
  hasTimetableFor,
  loadMyClass,
  loadTimetable,
  mergeSubjects,
  periodsMatchingSubject,
  saveMyClass,
  subjectsForGrade,
  weekRelationLabel,
  weekdayLabel,
  type MyClass,
  type TimetableData,
} from '../lib/timetable'
import {
  downloadAssessmentICS,
  loadNotifySettings,
  notifyPermission,
  requestNotifyPermission,
  runDdayNotifications,
  saveNotifySettings,
  showTestNotification,
  type DdayCandidate,
  type NotifySettings,
  type NotifySlot,
} from '../lib/notify'
import {
  IconBell,
  IconCalendar,
  IconCheck,
  IconClipboard,
  IconDownload,
  IconEdit,
  IconLink,
  IconPaperclip,
  IconPlus,
  IconSearch,
  IconTrash,
  IconX,
} from '../components/icons'
import { useToast } from '../components/Toast'
import {
  Badge,
  Button,
  Chip,
  EmptyState,
  Field,
  Modal,
  SectionHeading,
  Select,
  TextArea,
  TextInput,
} from '../components/ui'

const ACCEPT = '.pdf,.hwp,.hwpx,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.png,.jpg,.jpeg'

/** 창의적 체험활동 — 시간표에는 보이지만 수행평가 과목은 아닙니다. */
const ACTIVITY_RE = /(자율|동아리|진로활동|봉사|창체)/

function DdayBadge({ endDate }: { endDate: string }) {
  const info = ddayInfo(endDate)
  const tone =
    info.tone === 'urgent'
      ? 'bg-rose-600 text-white'
      : info.tone === 'soon'
        ? 'bg-ginkgo-400 text-forest-900'
        : info.tone === 'closed'
          ? 'bg-slate-200 text-slate-500'
          : 'bg-mint-200 text-forest-600'
  return (
    <span className={classNames('rounded-full px-2.5 py-1 text-[11px] font-bold leading-none', tone)}>
      {info.label}
    </span>
  )
}

function AttachmentChip({ attachment }: { attachment: Attachment }) {
  const isLink = attachment.kind === 'link'
  const content = (
    <>
      {isLink ? <IconLink width={13} height={13} /> : <IconPaperclip width={13} height={13} />}
      <span className="max-w-[190px] truncate">{attachment.name}</span>
      {!isLink && <IconDownload width={12} height={12} className="opacity-60" />}
    </>
  )
  return (
    <a
      href={attachment.url}
      target="_blank"
      rel="noreferrer"
      download={isLink ? undefined : attachment.name}
      title={isLink ? attachment.url : `${attachment.name} ${fileSummary(attachment)}`}
      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11.5px] font-medium text-forest-700 ring-1 ring-slate-200/80 transition hover:bg-forest-50 hover:text-forest-700 hover:ring-forest-200"
    >
      {content}
    </a>
  )
}

/* ----------------------------- 내 학년·반 ----------------------------- */

function ClassPicker({
  timetable,
  myClass,
  onChange,
}: {
  timetable: TimetableData | null
  myClass: MyClass
  onChange: (next: MyClass) => void
}) {
  const classNumbers = classNumbersOf(timetable, myClass.grade)

  return (
    <div className="rounded-2xl bg-white p-3.5 shadow-card ring-1 ring-slate-100">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-bold text-forest-900">내 학년 · 반</p>
        <span className="text-[11px] text-slate-400">
          {timetable ? 'NEIS 시간표 자동 연동' : '시간표 확인 중…'}
        </span>
      </div>

      <div className="mt-2 flex gap-1.5">
        {GRADES.map((grade) => (
          <Chip
            key={grade}
            active={myClass.grade === grade}
            onClick={() => {
              const numbers = classNumbersOf(timetable, grade)
              onChange({
                grade,
                classNo: numbers.includes(myClass.classNo) ? myClass.classNo : numbers[0],
              })
            }}
          >
            {grade}학년
          </Chip>
        ))}
      </div>

      <div className="no-scrollbar mt-2 flex gap-1.5 overflow-x-auto pb-0.5">
        {classNumbers.map((classNo) => (
          <Chip
            key={classNo}
            active={myClass.classNo === classNo}
            onClick={() => onChange({ grade: myClass.grade, classNo })}
          >
            {classNo}반
          </Chip>
        ))}
      </div>

      <p className="mt-2 text-[11px] leading-relaxed text-slate-400">
        고른 학년·반은 이 기기에 저장돼 다음에 열어도 그대로예요.
      </p>
    </div>
  )
}

/* ----------------------- 학생 전용 내 학년·반 카드 ---------------------- */

function StudentClassCard({
  student,
  timetable,
  onChange,
}: {
  student: StudentProfile
  timetable: TimetableData | null
  onChange: (next: MyClass) => void
}) {
  const [open, setOpen] = useState(false)
  const [grade, setGrade] = useState<Grade>(student.grade)
  const [classNo, setClassNo] = useState<number>(student.classNo)
  const numbers = classNumbersOf(timetable, grade)

  useEffect(() => {
    if (!open) return
    setGrade(student.grade)
    setClassNo(student.classNo)
  }, [open, student])

  useEffect(() => {
    if (!numbers.includes(classNo)) setClassNo(numbers[0] ?? 1)
  }, [numbers, classNo])

  return (
    <div className="rounded-2xl bg-white p-3.5 shadow-card ring-1 ring-slate-100">
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint-100 text-xl">
          🎒
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="text-[13.5px] font-bold text-forest-900">{student.name}</p>
            <Badge tone="brand">
              {student.grade}학년 {student.classNo}반 전용
            </Badge>
          </div>
          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
            우리 반 시간표와 우리 학년 수행평가만 보여 드려요.
          </p>
        </div>
        <Button variant="white" size="sm" onClick={() => setOpen(true)}>
          <IconEdit width={14} height={14} />
          학년·반 수정
        </Button>
      </div>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="내 학년·반 수정"
        description="반이 바뀌었다면 여기서 고쳐 주세요."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
              취소
            </Button>
            <Button
              size="sm"
              onClick={() => {
                onChange({ grade, classNo })
                setOpen(false)
              }}
            >
              저장
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div>
            <span className="mb-1.5 block text-[12px] font-semibold text-slate-600">학년</span>
            <div className="flex gap-1.5">
              {GRADES.map((value) => (
                <Chip key={value} active={grade === value} onClick={() => setGrade(value)}>
                  {value}학년
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <span className="mb-1.5 block text-[12px] font-semibold text-slate-600">반</span>
            <div className="flex flex-wrap gap-1.5">
              {numbers.map((value) => (
                <Chip key={value} active={classNo === value} onClick={() => setClassNo(value)}>
                  {value}반
                </Chip>
              ))}
            </div>
          </div>
        </div>
      </Modal>
    </div>
  )
}

/* ----------------------------- 주간 시간표 ---------------------------- */

function ClassTimetable({
  timetable,
  myClass,
  weekIndex,
  onWeekIndex,
  items,
}: {
  timetable: TimetableData | null
  myClass: MyClass
  weekIndex: number
  onWeekIndex: (next: number) => void
  items: Assessment[]
}) {
  const week = timetable?.weeks[weekIndex]
  const today = todayISO()

  const assessmentCells = useMemo(() => {
    const map = new Map<string, Assessment[]>()
    if (!week || !timetable) return map
    for (const item of items) {
      if (item.grade !== myClass.grade) continue
      if (!week.days.includes(item.endDate)) continue
      const matches = periodsMatchingSubject(
        timetable,
        myClass.grade,
        myClass.classNo,
        item.endDate,
        item.subject,
      )
      for (const match of matches) {
        const key = `${item.endDate}-${match.period}`
        map.set(key, [...(map.get(key) ?? []), item])
      }
    }
    return map
  }, [items, myClass, timetable, week])

  if (!timetable || !week) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-white/70 px-4 py-8 text-center text-[12.5px] leading-relaxed text-slate-500">
        NEIS 시간표를 아직 불러오지 못했어요.
        <br />
        잠시 뒤 다시 열어 주세요.
      </div>
    )
  }

  const rows = week.classes[`${myClass.grade}-${myClass.classNo}`] ?? []
  const periodCount = Math.max(
    1,
    timetable.periodCount ?? 7,
    ...rows.map((day) => (Array.isArray(day) ? day.length : 0)),
  )
  const todayIndex = dayIndex(today)
  const todayInWeek = week.days.includes(today)

  return (
    <div className="rounded-2xl bg-white p-3.5 shadow-card ring-1 ring-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[13px] font-bold text-forest-900">
            {myClass.grade}학년 {myClass.classNo}반 시간표
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            {weekRelationLabel(week.monday)} · {formatWeekRange(week.monday)}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onWeekIndex(Math.max(0, weekIndex - 1))}
            disabled={weekIndex <= 0}
            className="rounded-lg px-2 py-1.5 text-[12px] font-semibold text-forest-700 ring-1 ring-slate-200 transition hover:bg-forest-50 disabled:opacity-40"
          >
            이전 주
          </button>
          <button
            onClick={() => onWeekIndex(Math.min(timetable.weeks.length - 1, weekIndex + 1))}
            disabled={weekIndex >= timetable.weeks.length - 1}
            className="rounded-lg px-2 py-1.5 text-[12px] font-semibold text-forest-700 ring-1 ring-slate-200 transition hover:bg-forest-50 disabled:opacity-40"
          >
            다음 주
          </button>
        </div>
      </div>

      {todayInWeek && todayIndex >= 0 && (
        <div className="mt-2.5 rounded-xl bg-mint-100 px-3 py-2 text-[11.5px] leading-relaxed text-forest-800">
          <span className="font-bold">오늘 {weekdayLabel(today)}</span>{' '}
          {(() => {
            const todayPeriods = (rows[todayIndex] ?? [])
              .map((subject, index) => ({ subject, index }))
              .filter((cell) => cell.subject)
            if (todayPeriods.length === 0) return '— 수업이 없습니다.'
            return todayPeriods.map((cell) => `${cell.index + 1}교시 ${cell.subject}`).join(' · ')
          })()}
        </div>
      )}

      <div className="mt-2.5 overflow-x-auto">
        <table className="w-full min-w-[430px] border-separate border-spacing-0 text-[11.5px]">
          <thead>
            <tr>
              <th className="w-10 pb-1.5 text-[10.5px] font-semibold text-slate-400">교시</th>
              {week.days.map((day) => (
                <th
                  key={day}
                  className={classNames(
                    'pb-1.5 text-center text-[10.5px] font-semibold',
                    day === today ? 'text-forest-700' : 'text-slate-400',
                  )}
                >
                  {weekdayLabel(day)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: periodCount }, (_, index) => {
              const period = index + 1
              return (
                <tr key={period}>
                  <th className="py-0.5 pr-1 text-[10.5px] font-semibold text-slate-400">{period}</th>
                  {week.days.map((day) => {
                    const dayIdx = week.days.indexOf(day)
                    const subject = rows[dayIdx]?.[index] ?? null
                    const cells = assessmentCells.get(`${day}-${period}`) ?? []
                    const isToday = day === today
                    return (
                      <td key={`${day}-${period}`} className="p-0.5">
                        <div
                          className={classNames(
                            'min-h-[46px] rounded-lg px-1 py-1.5 text-center leading-tight transition',
                            subject ? 'bg-slate-50 text-forest-900' : 'bg-white text-slate-300',
                            isToday && 'bg-mint-100 ring-1 ring-forest-200',
                          )}
                        >
                          <span
                            className={classNames(
                              'block truncate text-[11px] font-semibold',
                              subject && ACTIVITY_RE.test(subject) && 'text-slate-400',
                            )}
                            title={subject ?? ''}
                          >
                            {subject ?? '—'}
                          </span>
                          {cells.map((item) => {
                            const diff = ddayInfo(item.endDate)
                            return (
                              <span
                                key={item.id}
                                className={classNames(
                                  'mt-1 inline-block rounded-full px-1.5 py-0.5 text-[9px] font-bold leading-none',
                                  diff.label === 'D-DAY'
                                    ? 'bg-rose-600 text-white'
                                    : diff.tone === 'urgent'
                                      ? 'bg-rose-100 text-rose-700'
                                      : 'bg-ginkgo-100 text-ginkgo-700',
                                )}
                              >
                                {diff.label === 'D-DAY' ? '오늘 수행!' : `수행 ${diff.label}`}
                              </span>
                            )
                          })}
                        </div>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10.5px] text-slate-400">
        <span className="inline-flex items-center gap-1">
          <span className="rounded-full bg-rose-600 px-1.5 py-0.5 text-[9px] font-bold text-white">
            오늘 수행!
          </span>
          수행평가 당일
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[9px] font-bold text-rose-700">
            수행 D-1
          </span>
          수행평가 과목 수업
        </span>
        <span className="md:hidden">· 표는 좌우로 넘겨 볼 수 있어요</span>
      </p>
    </div>
  )
}

/* --------------------------- 알림 설정 패널 --------------------------- */

function NotifyPanel({
  settings,
  onChange,
  permission,
  onRequest,
  onTest,
}: {
  settings: NotifySettings
  onChange: (next: NotifySettings) => void
  permission: NotificationPermission | 'unsupported'
  onRequest: () => void
  onTest: () => void
}) {
  const slotItems: { key: NotifySlot; label: string; hint: string }[] = [
    { key: 'd3', label: 'D-3', hint: '3일 전' },
    { key: 'd1', label: 'D-1', hint: '하루 전' },
    { key: 'day', label: '당일', hint: '아침' },
  ]

  const permissionText =
    permission === 'unsupported'
      ? '이 브라우저는 앱 알림을 지원하지 않아요.'
      : permission === 'granted'
        ? settings.enabled
          ? '알림이 켜져 있어요.'
          : '알림 권한은 허용됐지만 꺼져 있어요.'
        : permission === 'denied'
          ? '알림이 차단되어 있어요. 브라우저 설정에서 알림을 허용해 주세요.'
          : '아직 알림을 켜지 않았어요.'

  return (
    <section className="rounded-2xl bg-white p-4 shadow-card ring-1 ring-slate-100">
      <div className="flex items-start gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-mint-100 text-forest-600">
          <IconBell width={18} height={18} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13.5px] font-bold text-forest-900">🔔 수행평가 D-Day 알림</p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-slate-500">{permissionText}</p>
        </div>
        <div className="shrink-0">
          {permission === 'granted' ? (
            <Button variant={settings.enabled ? 'soft' : 'primary'} size="sm" onClick={onTest}>
              {settings.enabled ? '테스트 알림' : '알림 켜기'}
            </Button>
          ) : (
            <Button
              variant="primary"
              size="sm"
              onClick={onRequest}
              disabled={permission === 'unsupported'}
            >
              알림 켜기
            </Button>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-1.5">
        {slotItems.map((slot) => {
          const active = settings.enabled && settings.slots[slot.key]
          return (
            <button
              key={slot.key}
              onClick={() =>
                onChange({
                  ...settings,
                  enabled: true,
                  slots: { ...settings.slots, [slot.key]: !settings.slots[slot.key] },
                })
              }
              className={classNames(
                'rounded-xl border px-2 py-2 text-center transition',
                active
                  ? 'border-forest-300 bg-mint-100 text-forest-800'
                  : 'border-slate-200 bg-white text-slate-500 hover:border-forest-200',
              )}
            >
              <span className="flex items-center justify-center gap-1 text-[12px] font-bold">
                <span
                  className={classNames(
                    'flex h-3.5 w-3.5 items-center justify-center rounded-[4px] border',
                    active ? 'border-forest-500 bg-forest-500 text-white' : 'border-slate-300',
                  )}
                >
                  {active && <IconCheck width={10} height={10} strokeWidth={8} />}
                </span>
                {slot.label}
              </span>
              <span className="mt-0.5 block text-[10px] text-slate-400">{slot.hint}</span>
            </button>
          )
        })}
      </div>

      <p className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-[10.5px] leading-relaxed text-slate-500">
        앱을 완전히 꺼 두면 알림이 오지 않을 수 있어요. 그럴 땐 카드의{' '}
        <b className="text-forest-700">📅 폰 캘린더 알림 추가</b>를 눌러 아이폰·안드로이드 기본
        캘린더에 넣어 두면 확실하게 울려요.
      </p>
    </section>
  )
}

/* ---------------------------- 수행평가 카드 --------------------------- */

interface ClassHint {
  tone: 'match' | 'none' | 'unknown'
  text: string
}

function AssessmentCard({
  item,
  canEdit,
  hint,
  myClass,
  onEdit,
  onDelete,
  onIcs,
}: {
  item: Assessment
  canEdit: boolean
  hint: ClassHint | null
  myClass: MyClass
  onEdit: (item: Assessment) => void
  onDelete: (item: Assessment) => void
  onIcs: (item: Assessment) => void
}) {
  const [open, setOpen] = useState(false)
  const closed = ddayInfo(item.endDate).tone === 'closed'

  return (
    <article
      className={classNames(
        'group rounded-2xl bg-white p-4 shadow-card ring-1 ring-slate-100 transition hover:ring-forest-200',
        closed && 'opacity-[0.72]',
      )}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="brand">{item.grade}학년</Badge>
        <Badge tone="mint">{item.subject}</Badge>
        <span className="ml-auto flex items-center gap-1.5">
          <DdayBadge endDate={item.endDate} />
        </span>
      </div>

      <h3 className="mt-2.5 text-[15px] font-bold leading-snug text-forest-900">{item.title}</h3>

      <p
        className={classNames(
          'mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-slate-600',
          open ? '' : 'line-clamp-3',
        )}
      >
        {item.content}
      </p>
      {item.content.length > 110 && (
        <button
          onClick={() => setOpen((prev) => !prev)}
          className="mt-1 text-[11.5px] font-semibold text-forest-600 hover:underline"
        >
          {open ? '접기' : '자세히 보기'}
        </button>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <IconCalendar width={13} height={13} />
          {formatPeriod(item.startDate, item.endDate)}
        </span>
        {item.teacher && <span className="text-slate-400">{item.teacher}</span>}
      </div>

      {hint && (
        <p
          className={classNames(
            'mt-2.5 inline-flex items-start gap-1.5 rounded-xl px-2.5 py-1.5 text-[11.5px] font-semibold leading-relaxed',
            hint.tone === 'match'
              ? 'bg-mint-100 text-forest-800'
              : hint.tone === 'none'
                ? 'bg-slate-50 text-slate-500'
                : 'bg-ginkgo-50 text-ginkgo-700',
          )}
        >
          <IconClipboard width={13} height={13} className="mt-0.5 shrink-0" />
          {hint.text}
        </p>
      )}

      {item.attachments.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {item.attachments.map((attachment, index) => (
            <AttachmentChip key={`${attachment.name}-${index}`} attachment={attachment} />
          ))}
        </div>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
        {!closed && (
          <Button variant="white" size="sm" onClick={() => onIcs(item)}>
            <IconCalendar width={14} height={14} />
            📅 폰 캘린더 알림 추가 (.ics)
          </Button>
        )}
        <span className="ml-auto flex items-center gap-1.5">
          {canEdit && (
            <>
              <Button variant="ghost" size="sm" onClick={() => onEdit(item)}>
                <IconEdit width={14} height={14} />
                수정
              </Button>
              <Button variant="danger" size="sm" onClick={() => onDelete(item)}>
                <IconTrash width={14} height={14} />
                삭제
              </Button>
            </>
          )}
        </span>
      </div>

      <p className="mt-1.5 text-right text-[10px] text-slate-300">
        {myClass.grade}-{myClass.classNo}반 기준 안내
      </p>
    </article>
  )
}

/* --------------------------- 등록/수정 폼 --------------------------- */

interface FormState {
  grade: Grade
  subject: string
  title: string
  content: string
  startDate: string
  endDate: string
  teacher: string
  attachments: Attachment[]
}

const emptyForm = (grade: Grade, subject: string): FormState => ({
  grade,
  subject,
  title: '',
  content: '',
  startDate: todayISO(),
  endDate: todayISO(),
  teacher: '',
  attachments: [],
})

function AssessmentFormModal({
  open,
  editing,
  timetable,
  defaultClass,
  onClose,
  onSaved,
}: {
  open: boolean
  editing: Assessment | null
  timetable: TimetableData | null
  defaultClass: MyClass
  onClose: () => void
  onSaved: () => void
}) {
  const { toast } = useToast()
  const [form, setForm] = useState<FormState>(() => emptyForm(defaultClass.grade, '국어'))
  const [linkName, setLinkName] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const subjects = useMemo(() => {
    const base = subjectsForGrade(timetable, form.grade)
    return mergeSubjects(base, [form.subject])
  }, [timetable, form.grade, form.subject])

  useEffect(() => {
    if (!open) return
    setError('')
    setLinkName('')
    setLinkUrl('')
    if (editing) {
      setForm({
        grade: editing.grade,
        subject: editing.subject,
        title: editing.title,
        content: editing.content,
        startDate: editing.startDate,
        endDate: editing.endDate,
        teacher: editing.teacher ?? '',
        attachments: editing.attachments,
      })
    } else {
      const grade = defaultClass.grade
      setForm(emptyForm(grade, subjectsForGrade(timetable, grade)[0] ?? '국어'))
    }
  }, [open, editing, defaultClass.grade, timetable])

  const patch = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const changeGrade = (grade: Grade) => {
    const list = subjectsForGrade(timetable, grade)
    setForm((prev) => ({
      ...prev,
      grade,
      subject: list.some((name) => name === prev.subject) ? prev.subject : (list[0] ?? prev.subject),
    }))
  }

  const addLink = () => {
    const url = linkUrl.trim()
    if (!url) return
    const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`
    setForm((prev) => ({
      ...prev,
      attachments: [
        ...prev.attachments,
        { name: linkName.trim() || normalized, url: normalized, kind: 'link' },
      ],
    }))
    setLinkName('')
    setLinkUrl('')
  }

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    setUploading(true)
    try {
      const uploaded: Attachment[] = []
      for (const file of Array.from(files)) {
        uploaded.push(await uploadFile(file))
      }
      setForm((prev) => ({ ...prev, attachments: [...prev.attachments, ...uploaded] }))
      toast('파일을 첨부했습니다.')
    } catch (err) {
      toast(err instanceof Error ? err.message : '파일 첨부에 실패했습니다.', 'error')
    } finally {
      setUploading(false)
    }
  }

  const removeAttachment = (index: number) =>
    setForm((prev) => ({ ...prev, attachments: prev.attachments.filter((_, i) => i !== index) }))

  const submit = async () => {
    if (!form.title.trim()) return setError('제목을 입력해 주세요.')
    if (!form.content.trim()) return setError('평가 내용과 기준을 입력해 주세요.')
    if (!form.startDate || !form.endDate) return setError('평가 기간을 입력해 주세요.')
    if (form.endDate < form.startDate) return setError('평가 종료일이 시작일보다 빠를 수 없습니다.')

    setSaving(true)
    setError('')
    try {
      await saveAssessment(
        {
          grade: form.grade,
          subject: form.subject,
          title: form.title.trim(),
          content: form.content.trim(),
          startDate: form.startDate,
          endDate: form.endDate,
          teacher: form.teacher.trim() || undefined,
          attachments: form.attachments,
        },
        editing?.id,
      )
      toast(editing ? '수행평가를 수정했습니다.' : '수행평가를 등록했습니다.')
      onSaved()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : '저장에 실패했습니다.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? '수행평가 수정' : '수행평가 등록'}
      description="학생 화면에 바로 표시됩니다."
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            취소
          </Button>
          <Button size="sm" onClick={submit} disabled={saving || uploading}>
            {saving ? '저장 중…' : editing ? '수정 저장' : '등록하기'}
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <Field label="학년" required>
            <Select
              value={form.grade}
              onChange={(event) => changeGrade(Number(event.target.value) as Grade)}
            >
              {GRADES.map((grade) => (
                <option key={grade} value={grade}>
                  {grade}학년
                </option>
              ))}
            </Select>
          </Field>
          <Field label="과목" required hint={`${form.grade}학년 편성 교과`}>
            <Select value={form.subject} onChange={(event) => patch('subject', event.target.value)}>
              {subjects.map((subject) => (
                <option key={subject} value={subject}>
                  {subject}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="제목" required>
          <TextInput
            value={form.title}
            placeholder="예) 시 낭송 수행평가"
            onChange={(event) => patch('title', event.target.value)}
          />
        </Field>

        <Field label="평가 내용 · 기준" required>
          <TextArea
            value={form.content}
            placeholder="평가 방법, 분량, 채점 기준을 학생이 알 수 있게 적어 주세요."
            onChange={(event) => patch('content', event.target.value)}
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="시작일" required>
            <TextInput
              type="date"
              value={form.startDate}
              onChange={(event) => patch('startDate', event.target.value)}
            />
          </Field>
          <Field label="마감일" required>
            <TextInput
              type="date"
              value={form.endDate}
              onChange={(event) => patch('endDate', event.target.value)}
            />
          </Field>
        </div>

        <Field label="담당 선생님" hint="비워 두면 표시되지 않습니다.">
          <TextInput
            value={form.teacher}
            placeholder="예) 국어과 김선생"
            onChange={(event) => patch('teacher', event.target.value)}
          />
        </Field>

        <div>
          <span className="mb-1.5 block text-[12px] font-semibold text-slate-600">참고자료</span>

          {form.attachments.length > 0 && (
            <ul className="mb-2 space-y-1.5">
              {form.attachments.map((attachment, index) => (
                <li
                  key={`${attachment.name}-${index}`}
                  className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-[12px] text-forest-800"
                >
                  {attachment.kind === 'link' ? (
                    <IconLink width={14} height={14} className="shrink-0 text-forest-500" />
                  ) : (
                    <IconPaperclip width={14} height={14} className="shrink-0 text-forest-500" />
                  )}
                  <span className="min-w-0 flex-1 truncate">{attachment.name}</span>
                  <span className="text-[10px] text-slate-400">{fileSummary(attachment)}</span>
                  <button
                    onClick={() => removeAttachment(index)}
                    className="rounded p-1 text-slate-400 hover:bg-white hover:text-rose-600"
                    aria-label="첨부 삭제"
                  >
                    <IconX width={13} height={13} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="rounded-xl border border-dashed border-slate-200 p-3">
            <div className="flex flex-col gap-2 sm:flex-row">
              <TextInput
                value={linkName}
                placeholder="링크 이름 (선택)"
                onChange={(event) => setLinkName(event.target.value)}
              />
              <div className="flex gap-2">
                <TextInput
                  value={linkUrl}
                  placeholder="https://..."
                  onChange={(event) => setLinkUrl(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') addLink()
                  }}
                />
                <Button variant="soft" size="sm" onClick={addLink} disabled={!linkUrl.trim()}>
                  <IconPlus width={14} height={14} />
                  추가
                </Button>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <label
                className={classNames(
                  'inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-[12px] font-semibold text-forest-700 ring-1 ring-slate-200 transition hover:bg-forest-50',
                  uploading && 'pointer-events-none opacity-60',
                )}
              >
                <IconPaperclip width={14} height={14} />
                {uploading ? '업로드 중…' : '파일 첨부'}
                <input
                  type="file"
                  multiple
                  accept={ACCEPT}
                  className="hidden"
                  onChange={(event) => {
                    void handleFiles(event.target.files)
                    event.target.value = ''
                  }}
                />
              </label>
              <span className="text-[10.5px] text-slate-400">
                PDF·한글·이미지 등 · Supabase 연결 시 Storage에 저장
              </span>
            </div>
          </div>
        </div>

        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
      </div>
    </Modal>
  )
}

/* ------------------------------- 페이지 ------------------------------ */

export default function AssessmentsPage() {
  const { canManageAssessments, student, role, updateStudent, openLogin } = useAuth()
  const { toast } = useToast()
  const [items, setItems] = useState<Assessment[]>([])
  const [loading, setLoading] = useState(true)
  const [grade, setGrade] = useState<Grade | 'all'>('all')
  const [subject, setSubject] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [showClosed, setShowClosed] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Assessment | null>(null)

  const [timetable, setTimetable] = useState<TimetableData | null>(null)
  const [savedClass, setSavedClass] = useState<MyClass>(() => loadMyClass())
  /** 학생·학생회 임원으로 로그인하면 내 학년·반으로 고정됩니다. */
  const myClass = useMemo<MyClass>(
    () => (student ? { grade: student.grade, classNo: student.classNo } : savedClass),
    [student, savedClass],
  )
  /** 학생 전용 화면: 학년 선택 버튼을 숨기고 내 학년만 보여 줍니다. */
  const gradeFilter: Grade | 'all' = student ? student.grade : grade
  const [weekIndex, setWeekIndex] = useState(0)
  const [settings, setSettings] = useState<NotifySettings>(() => loadNotifySettings())
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() =>
    notifyPermission(),
  )

  const today = todayISO()

  const refresh = useCallback(async () => {
    try {
      const rows = await listAssessments()
      setItems(rows)
    } catch (err) {
      toast(err instanceof Error ? err.message : '수행평가를 불러오지 못했습니다.', 'error')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void refresh()
  }, [refresh])

  useEffect(() => {
    let alive = true
    void loadTimetable().then((data) => {
      if (!alive) return
      setTimetable(data)
      if (data) setWeekIndex(defaultWeekIndex(data))
    })
    return () => {
      alive = false
    }
  }, [])

  const updateMyClass = (next: MyClass) => {
    if (student) {
      updateStudent({ grade: next.grade, classNo: next.classNo })
      return
    }
    setSavedClass(next)
    saveMyClass(next)
  }

  const updateSettings = (next: NotifySettings) => {
    setSettings(next)
    saveNotifySettings(next)
  }

  /* --------------------------- 시간표 매칭 --------------------------- */

  const matchPeriods = useCallback(
    (item: Assessment): number[] => {
      if (item.grade !== myClass.grade) return []
      return periodsMatchingSubject(
        timetable,
        myClass.grade,
        myClass.classNo,
        item.endDate,
        item.subject,
      ).map((match) => match.period)
    },
    [timetable, myClass],
  )

  const hintFor = (item: Assessment): ClassHint | null => {
    if (item.grade !== myClass.grade) return null
    if (!timetable) return null
    const periods = matchPeriods(item)
    if (periods.length > 0) {
      return {
        tone: 'match',
        text: `우리 반 시간표: ${periods.map((period) => `${period}교시`).join(' · ')} ${item.subject}`,
      }
    }
    if (dayIndex(item.endDate) === -1) {
      return { tone: 'none', text: '주말이라 이 날은 수업이 없어요.' }
    }
    if (!hasTimetableFor(timetable, item.endDate)) {
      return { tone: 'unknown', text: '이 날짜 시간표는 아직 받지 못했어요.' }
    }
    return {
      tone: 'none',
      text: `${myClass.grade}-${myClass.classNo}반 시간표에 ${item.subject} 수업이 없어요.`,
    }
  }

  /* ---------------------------- 알림 보내기 --------------------------- */

  useEffect(() => {
    if (loading || items.length === 0) return
    const candidates: DdayCandidate[] = items
      .filter((item) => item.grade === myClass.grade && item.endDate >= today)
      .map((item) => ({
        id: item.id,
        title: item.title,
        subject: item.subject,
        date: item.endDate,
        periods: matchPeriods(item),
      }))
    const run = () => {
      void runDdayNotifications(
        candidates,
        settings,
        `${myClass.grade}-${myClass.classNo}반`,
        today,
      )
    }
    run()
    const onVisible = () => {
      if (document.visibilityState === 'visible') run()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [loading, items, myClass, settings, matchPeriods, today])

  const handleRequestPermission = async () => {
    const next = await requestNotifyPermission()
    setPermission(next)
    if (next === 'granted') {
      updateSettings({ ...settings, enabled: true })
      toast('알림을 켰어요. 테스트 알림을 보냈습니다.')
    } else if (next === 'denied') {
      toast('알림이 차단되었어요. 브라우저 설정에서 허용해 주세요.', 'error')
    } else if (next === 'unsupported') {
      toast('이 브라우저는 앱 알림을 지원하지 않아요.', 'error')
    }
  }

  const handleTestNotification = async () => {
    if (!settings.enabled) {
      updateSettings({ ...settings, enabled: true })
      toast('D-day 알림을 켰어요.')
      return
    }
    const ok = await showTestNotification()
    toast(ok ? '테스트 알림을 보냈어요.' : '알림을 보내지 못했어요.', ok ? 'success' : 'error')
  }

  const handleIcs = (item: Assessment) => {
    downloadAssessmentICS({
      id: item.id,
      title: item.title,
      subject: item.subject,
      content: item.content,
      endDate: item.endDate,
      grade: item.grade,
      teacher: item.teacher,
      periods: matchPeriods(item),
      className: `${myClass.classNo}반`,
    })
    toast('📅 캘린더 파일을 내려받았어요. 열어서 일정을 추가해 주세요.')
  }

  /* ------------------------------ 필터 ------------------------------ */

  const subjectOptions = useMemo(() => {
    const base = subjectsForGrade(timetable, myClass.grade)
    const extras = items
      .filter((item) => item.grade === myClass.grade)
      .map((item) => item.subject)
    return mergeSubjects(base, extras)
  }, [timetable, myClass.grade, items])

  useEffect(() => {
    if (subject !== 'all' && !subjectOptions.some((name) => name === subject)) setSubject('all')
  }, [subject, subjectOptions])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((item) => {
      if (gradeFilter !== 'all' && item.grade !== gradeFilter) return false
      if (subject !== 'all' && item.subject !== subject) return false
      if (!q) return true
      return [item.title, item.content, item.subject, item.teacher ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [items, gradeFilter, subject, query])

  const upcoming = filtered
    .filter((item) => item.endDate >= today)
    .sort((a, b) => a.endDate.localeCompare(b.endDate))
  const closed = filtered
    .filter((item) => item.endDate < today)
    .sort((a, b) => b.endDate.localeCompare(a.endDate))

  const thisWeek = items.filter((item) => {
    if (student && item.grade !== student.grade) return false
    const diff = ddayInfo(item.endDate)
    return item.endDate >= today && (diff.label === 'D-DAY' || /^D-[1-7]$/.test(diff.label))
  }).length

  const next = items
    .filter((item) => item.endDate >= today && (!student || item.grade === student.grade))
    .sort((a, b) => a.endDate.localeCompare(b.endDate))[0]

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const handleDelete = async (item: Assessment) => {
    if (!window.confirm(`'${item.title}' 수행평가를 삭제할까요?`)) return
    try {
      await deleteAssessment(item.id)
      toast('삭제했습니다.')
      void refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : '삭제에 실패했습니다.', 'error')
    }
  }

  return (
    <div className="space-y-4">
      {/* 히어로 */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-700 via-forest-600 to-forest-500 px-5 py-5 text-white shadow-card">
        <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-ginkgo-300/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-10 h-48 w-48 rounded-full bg-forest-300/15 blur-3xl" />
        <div className="relative">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-wide text-ginkgo-200">{todayLabel()}</p>
              <h1 className="mt-1 text-xl font-bold">수행평가 일정</h1>
              <p className="mt-1 text-[12.5px] text-mint-200/90">
                우리 반 시간표와 함께 D-Day를 놓치지 않게 알려 드려요.
              </p>
            </div>
            {canManageAssessments && (
              <Button variant="white" size="sm" onClick={openCreate} className="shrink-0">
                <IconPlus width={15} height={15} />
                등록
              </Button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            <div className="rounded-2xl bg-white/10 px-3 py-2.5 ring-1 ring-white/10">
              <p className="text-[10.5px] text-mint-200">이번 주 마감</p>
              <p className="mt-0.5 text-lg font-bold">
                {thisWeek}
                <span className="ml-0.5 text-[11px] font-medium text-mint-200/75">건</span>
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 px-3 py-2.5 ring-1 ring-white/10">
              <p className="text-[10.5px] text-mint-200">진행 중</p>
              <p className="mt-0.5 text-lg font-bold">
                {upcoming.length}
                <span className="ml-0.5 text-[11px] font-medium text-mint-200/75">건</span>
              </p>
            </div>
            <div className="rounded-2xl bg-white/10 px-3 py-2.5 ring-1 ring-white/10">
              <p className="text-[10.5px] text-mint-200">다음 마감</p>
              <p className="mt-0.5 truncate text-sm font-bold">
                {next ? ddayInfo(next.endDate).label : '—'}
              </p>
            </div>
          </div>
          {next && (
            <p className="mt-2.5 truncate text-[11.5px] text-mint-200/85">
              다음: <span className="font-semibold text-white">{next.title}</span> ·{' '}
              {next.grade}학년 {next.subject}
            </p>
          )}
        </div>
      </section>

      {/* 알림 패널 */}
      <NotifyPanel
        settings={settings}
        onChange={updateSettings}
        permission={permission}
        onRequest={handleRequestPermission}
        onTest={handleTestNotification}
      />

      {/* 내 학년·반 + 시간표 */}
      {student ? (
        <StudentClassCard student={student} timetable={timetable} onChange={updateMyClass} />
      ) : (
        <>
          {role === null && (
            <button
              onClick={openLogin}
              className="flex w-full items-center gap-2.5 rounded-2xl border border-dashed border-forest-200 bg-mint-100/50 px-3.5 py-3 text-left transition hover:bg-mint-100"
            >
              <span className="text-lg">🎒</span>
              <span className="min-w-0 flex-1 text-[12px] leading-relaxed text-forest-800">
                학생으로 로그인하면 <b>우리 반 시간표</b>와 <b>우리 학년 수행평가</b>만 보여요.
              </span>
              <span className="shrink-0 text-[11.5px] font-bold text-forest-600">로그인 →</span>
            </button>
          )}
          <ClassPicker timetable={timetable} myClass={myClass} onChange={updateMyClass} />
        </>
      )}
      <ClassTimetable
        timetable={timetable}
        myClass={myClass}
        weekIndex={weekIndex}
        onWeekIndex={setWeekIndex}
        items={items}
      />

      {/* 필터 */}
      <section className="rounded-2xl bg-white p-3.5 shadow-card ring-1 ring-slate-100">
        {student ? (
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">
              {student.grade}학년 {student.classNo}반 전용
            </Badge>
            <span className="text-[11.5px] text-slate-500">
              다른 학년 수행평가는 숨겨 두었어요.
            </span>
          </div>
        ) : (
          <div className="flex gap-1.5">
            <Chip active={grade === 'all'} onClick={() => setGrade('all')}>
              전체
            </Chip>
            {GRADES.map((value) => (
              <Chip key={value} active={grade === value} onClick={() => setGrade(value)}>
                {value}학년
              </Chip>
            ))}
          </div>
        )}

        <div className="relative mt-2.5">
          <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 md:flex-wrap md:overflow-visible">
            <Chip active={subject === 'all'} onClick={() => setSubject('all')}>
              전체 과목
            </Chip>
            {subjectOptions.map((value) => (
              <Chip key={value} active={subject === value} onClick={() => setSubject(value)}>
                {value}
              </Chip>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-white to-transparent md:hidden" />
        </div>

        <div className="relative mt-2.5">
          <IconSearch
            width={16}
            height={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="제목·내용·과목으로 검색"
            className="h-10 w-full rounded-xl bg-slate-50 pl-9 pr-9 text-[13px] text-forest-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-mint-200"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              aria-label="검색 지우기"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-100"
            >
              <IconX width={13} height={13} />
            </button>
          )}
        </div>
      </section>

      {/* 목록 */}
      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((key) => (
            <div key={key} className="h-32 animate-pulse rounded-2xl bg-white/70 ring-1 ring-slate-100" />
          ))}
        </div>
      ) : upcoming.length === 0 && closed.length === 0 ? (
        <EmptyState
          icon={<IconClipboard width={22} height={22} />}
          title="조건에 맞는 수행평가가 없습니다"
          description="학년·과목 필터를 바꾸거나 검색어를 지워 보세요."
          action={
            <Button
              variant="soft"
              size="sm"
              onClick={() => {
                setGrade('all')
                setSubject('all')
                setQuery('')
              }}
            >
              필터 초기화
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          <SectionHeading
            title={student ? `${student.grade}학년 수행평가` : '진행 중 · 예정'}
            subtitle={`${upcoming.length}건 · 마감이 가까운 순`}
            right={
              canManageAssessments ? (
                <Button variant="soft" size="sm" onClick={openCreate}>
                  <IconPlus width={14} height={14} />
                  수행평가 등록
                </Button>
              ) : undefined
            }
          />
          {upcoming.length === 0 ? (
            <div className="rounded-2xl bg-white px-4 py-8 text-center text-[13px] text-slate-500 ring-1 ring-slate-100">
              예정된 수행평가가 없습니다.
            </div>
          ) : (
            upcoming.map((item) => (
              <AssessmentCard
                key={item.id}
                item={item}
                canEdit={canManageAssessments}
                hint={hintFor(item)}
                myClass={myClass}
                onEdit={(target) => {
                  setEditing(target)
                  setFormOpen(true)
                }}
                onDelete={handleDelete}
                onIcs={handleIcs}
              />
            ))
          )}

          {closed.length > 0 && (
            <div className="pt-2">
              <button
                onClick={() => setShowClosed((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-xl px-1 py-2 text-[12.5px] font-semibold text-slate-500 hover:text-forest-800"
              >
                <span>지난 수행평가 {closed.length}건</span>
                <span className="text-[11px]">{showClosed ? '접기' : '펼치기'}</span>
              </button>
              {showClosed && (
                <div className="space-y-3">
                  {closed.map((item) => (
                    <AssessmentCard
                      key={item.id}
                      item={item}
                      canEdit={canManageAssessments}
                      hint={hintFor(item)}
                      myClass={myClass}
                      onEdit={(target) => {
                        setEditing(target)
                        setFormOpen(true)
                      }}
                      onDelete={handleDelete}
                      onIcs={handleIcs}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {canManageAssessments && (
        <div className="flex items-center justify-center pt-1">
          <Button variant="ghost" size="sm" onClick={openCreate}>
            <IconCheck width={14} height={14} />
            선생님 모드 · 수행평가 등록/수정
          </Button>
        </div>
      )}

      <AssessmentFormModal
        open={formOpen}
        editing={editing}
        timetable={timetable}
        defaultClass={myClass}
        onClose={() => setFormOpen(false)}
        onSaved={() => void refresh()}
      />

      <p className="pb-2 text-center text-[10.5px] text-slate-400">
        관양중학교 스마트 학교생활 도우미 · 문의는 교무실로
      </p>
    </div>
  )
}
