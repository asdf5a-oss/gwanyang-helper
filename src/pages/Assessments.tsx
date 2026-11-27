import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../lib/auth'
import { deleteAssessment, listAssessments, saveAssessment } from '../lib/db'
import { fileSummary, uploadFile } from '../lib/files'
import {
  GRADES,
  SUBJECTS,
  type Assessment,
  type Attachment,
  type Grade,
} from '../lib/types'
import {
  classNames,
  ddayInfo,
  formatPeriod,
  todayISO,
  todayLabel,
} from '../lib/utils'
import {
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

function AssessmentCard({
  item,
  canEdit,
  onEdit,
  onDelete,
}: {
  item: Assessment
  canEdit: boolean
  onEdit: (item: Assessment) => void
  onDelete: (item: Assessment) => void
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

      {item.attachments.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {item.attachments.map((attachment, index) => (
            <AttachmentChip key={`${attachment.name}-${index}`} attachment={attachment} />
          ))}
        </div>
      )}

      {canEdit && (
        <div className="mt-3 flex items-center justify-end gap-1.5 border-t border-slate-100 pt-2.5">
          <Button variant="ghost" size="sm" onClick={() => onEdit(item)}>
            <IconEdit width={14} height={14} />
            수정
          </Button>
          <Button variant="danger" size="sm" onClick={() => onDelete(item)}>
            <IconTrash width={14} height={14} />
            삭제
          </Button>
        </div>
      )}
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

const emptyForm = (): FormState => ({
  grade: 1,
  subject: '국어',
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
  onClose,
  onSaved,
}: {
  open: boolean
  editing: Assessment | null
  onClose: () => void
  onSaved: () => void
}) {
  const { toast } = useToast()
  const [form, setForm] = useState<FormState>(emptyForm)
  const [linkName, setLinkName] = useState('')
  const [linkUrl, setLinkUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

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
      setForm(emptyForm())
    }
  }, [open, editing])

  const patch = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const addLink = () => {
    const url = linkUrl.trim()
    if (!url) return
    const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`
    setForm((prev) => ({
      ...prev,
      attachments: [...prev.attachments, { name: linkName.trim() || normalized, url: normalized, kind: 'link' }],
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
              onChange={(event) => patch('grade', Number(event.target.value) as Grade)}
            >
              {GRADES.map((grade) => (
                <option key={grade} value={grade}>
                  {grade}학년
                </option>
              ))}
            </Select>
          </Field>
          <Field label="과목" required>
            <Select value={form.subject} onChange={(event) => patch('subject', event.target.value)}>
              {SUBJECTS.map((subject) => (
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
  const { isTeacher } = useAuth()
  const { toast } = useToast()
  const [items, setItems] = useState<Assessment[]>([])
  const [loading, setLoading] = useState(true)
  const [grade, setGrade] = useState<Grade | 'all'>('all')
  const [subject, setSubject] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [showClosed, setShowClosed] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Assessment | null>(null)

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

  const today = todayISO()

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((item) => {
      if (grade !== 'all' && item.grade !== grade) return false
      if (subject !== 'all' && item.subject !== subject) return false
      if (!q) return true
      return [item.title, item.content, item.subject, item.teacher ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [items, grade, subject, query])

  const upcoming = filtered
    .filter((item) => item.endDate >= today)
    .sort((a, b) => a.endDate.localeCompare(b.endDate))
  const closed = filtered
    .filter((item) => item.endDate < today)
    .sort((a, b) => b.endDate.localeCompare(a.endDate))

  const thisWeek = items.filter((item) => {
    const diff = ddayInfo(item.endDate)
    return item.endDate >= today && (diff.label === 'D-DAY' || /^D-[1-7]$/.test(diff.label))
  }).length

  const next = items
    .filter((item) => item.endDate >= today)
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
                놓치지 말아야 할 평가와 참고자료를 모았어요.
              </p>
            </div>
            {isTeacher && (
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

      {/* 필터 */}
      <section className="rounded-2xl bg-white p-3.5 shadow-card ring-1 ring-slate-100">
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

        <div className="relative mt-2.5">
          <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5 md:flex-wrap md:overflow-visible">
            <Chip active={subject === 'all'} onClick={() => setSubject('all')}>
              전체 과목
            </Chip>
            {SUBJECTS.map((value) => (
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
            title="진행 중 · 예정"
            subtitle={`${upcoming.length}건 · 마감이 가까운 순`}
            right={
              isTeacher ? (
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
                canEdit={isTeacher}
                onEdit={(target) => {
                  setEditing(target)
                  setFormOpen(true)
                }}
                onDelete={handleDelete}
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
                      canEdit={isTeacher}
                      onEdit={(target) => {
                        setEditing(target)
                        setFormOpen(true)
                      }}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {isTeacher && (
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
        onClose={() => setFormOpen(false)}
        onSaved={() => void refresh()}
      />

      <p className="pb-2 text-center text-[10.5px] text-slate-400">
        관양중학교 스마트 학교생활 도우미 · 문의는 교무실로
      </p>
    </div>
  )
}
