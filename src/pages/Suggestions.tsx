import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../lib/auth'
import {
  createSuggestion,
  deleteSuggestion,
  listSuggestions,
  updateSuggestion,
} from '../lib/db'
import {
  GRADES,
  SUGGESTION_CATEGORIES,
  type Grade,
  type Suggestion,
  type SuggestionCategory,
  type SuggestionStatus,
} from '../lib/types'
import { classNames, formatDate, timeAgo } from '../lib/utils'
import {
  IconCheck,
  IconLock,
  IconMail,
  IconSend,
  IconShield,
  IconTrash,
  IconUser,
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

const categoryTone: Record<SuggestionCategory, 'mint' | 'gold' | 'purple' | 'gray'> = {
  급식: 'gold',
  시설: 'mint',
  학교생활: 'purple',
  기타: 'gray',
}

function authorLabel(item: Suggestion): string {
  if (item.anonymous) return '익명'
  const parts = []
  if (item.grade) parts.push(`${item.grade}학년`)
  if (item.nickname) parts.push(item.nickname)
  return parts.length > 0 ? parts.join(' ') : '학생'
}

function SuggestionCard({
  item,
  canManage,
  onChanged,
}: {
  item: Suggestion
  canManage: boolean
  onChanged: () => void
}) {
  const { toast } = useToast()
  const [answerOpen, setAnswerOpen] = useState(false)
  const [draft, setDraft] = useState(item.answer ?? '')
  const [saving, setSaving] = useState(false)

  const hidden = item.secret && !canManage

  const save = async () => {
    if (!draft.trim()) {
      toast('답변 내용을 입력해 주세요.', 'error')
      return
    }
    setSaving(true)
    try {
      await updateSuggestion(item.id, {
        answer: draft.trim(),
        answeredAt: new Date().toISOString(),
        status: '반영완료',
      })
      toast('답변을 등록했습니다.')
      setAnswerOpen(false)
      onChanged()
    } catch (err) {
      toast(err instanceof Error ? err.message : '답변 등록에 실패했습니다.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const setStatus = async (status: SuggestionStatus) => {
    try {
      await updateSuggestion(item.id, { status })
      toast(`상태를 '${status}'(으)로 바꿨습니다.`)
      onChanged()
    } catch (err) {
      toast(err instanceof Error ? err.message : '상태 변경에 실패했습니다.', 'error')
    }
  }

  const remove = async () => {
    if (!window.confirm('이 건의를 삭제할까요?')) return
    try {
      await deleteSuggestion(item.id)
      toast('삭제했습니다.')
      onChanged()
    } catch (err) {
      toast(err instanceof Error ? err.message : '삭제에 실패했습니다.', 'error')
    }
  }

  return (
    <article className="rounded-2xl bg-white p-4 shadow-card ring-1 ring-slate-100">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone={categoryTone[item.category]}>{item.category}</Badge>
        <Badge tone={item.status === '반영완료' ? 'green' : 'outline'}>{item.status}</Badge>
        {item.secret && (
          <Badge tone="gray">
            <IconLock width={11} height={11} />
            비밀글
          </Badge>
        )}
        <span className="ml-auto text-[11px] text-slate-400">{timeAgo(item.createdAt)}</span>
      </div>

      <h3 className="mt-2 text-[14.5px] font-bold leading-snug text-forest-900">{item.title}</h3>

      {hidden ? (
        <div className="mt-2 flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-3 text-[12px] text-slate-500">
          <IconLock width={15} height={15} className="text-slate-400" />
          비밀글입니다. 작성자와 학생회·선생님만 내용을 볼 수 있어요.
        </div>
      ) : (
        <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-slate-600">
          {item.content}
        </p>
      )}

      <div className="mt-2.5 flex items-center gap-1 text-[11.5px] text-slate-400">
        <IconUser width={13} height={13} />
        {hidden ? '작성자 비공개' : authorLabel(item)}
      </div>

      {item.answer && !hidden && (
        <div className="mt-3 rounded-xl border border-mint-200 bg-mint-100/70 px-3.5 py-3">
          <p className="flex items-center gap-1.5 text-[11.5px] font-bold text-forest-700">
            <IconShield width={13} height={13} />
            학생회 · 선생님 답변
            {item.answeredAt && (
              <span className="font-medium text-forest-500/80">{formatDate(item.answeredAt.slice(0, 10))}</span>
            )}
          </p>
          <p className="mt-1.5 whitespace-pre-line text-[12.5px] leading-relaxed text-forest-800">
            {item.answer}
          </p>
        </div>
      )}

      {canManage && (
        <div className="mt-3 space-y-2 border-t border-slate-100 pt-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-slate-500">상태</span>
            {(['검토중', '반영완료'] as SuggestionStatus[]).map((status) => (
              <button
                key={status}
                onClick={() => setStatus(status)}
                className={classNames(
                  'rounded-lg px-2.5 py-1 text-[11.5px] font-semibold transition',
                  item.status === status
                    ? 'bg-forest-700 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200',
                )}
              >
                {status}
              </button>
            ))}
            <div className="ml-auto flex items-center gap-1">
              <Button variant="soft" size="sm" onClick={() => setAnswerOpen((prev) => !prev)}>
                <IconSend width={13} height={13} />
                {item.answer ? '답변 수정' : '답변 달기'}
              </Button>
              <Button variant="danger" size="sm" onClick={remove} aria-label="삭제">
                <IconTrash width={14} height={14} />
              </Button>
            </div>
          </div>

          {answerOpen && (
            <div className="space-y-2 rounded-xl bg-slate-50 p-2.5">
              <TextArea
                value={draft}
                placeholder="학생에게 전달할 답변을 적어 주세요."
                className="min-h-[80px] bg-white"
                onChange={(event) => setDraft(event.target.value)}
              />
              <div className="flex justify-end gap-1.5">
                <Button variant="ghost" size="sm" onClick={() => setAnswerOpen(false)}>
                  취소
                </Button>
                <Button size="sm" onClick={save} disabled={saving}>
                  {saving ? '등록 중…' : '답변 등록'}
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </article>
  )
}

interface FormState {
  title: string
  content: string
  category: SuggestionCategory
  anonymous: boolean
  grade: Grade
  nickname: string
  secret: boolean
}

const emptyForm = (): FormState => ({
  title: '',
  content: '',
  category: '학교생활',
  anonymous: false,
  grade: 1,
  nickname: '',
  secret: false,
})

function SuggestionFormModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  onSaved: () => void
}) {
  const { toast } = useToast()
  const [form, setForm] = useState<FormState>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setForm(emptyForm())
    setError('')
  }, [open])

  const patch = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const submit = async () => {
    if (!form.title.trim()) return setError('건의 제목을 입력해 주세요.')
    if (!form.content.trim()) return setError('건의 내용을 입력해 주세요.')
    setSaving(true)
    setError('')
    try {
      await createSuggestion({
        title: form.title.trim(),
        content: form.content.trim(),
        category: form.category,
        anonymous: form.anonymous,
        grade: form.anonymous ? null : form.grade,
        nickname: form.anonymous ? null : form.nickname.trim() || null,
        secret: form.secret,
      })
      toast('건의를 등록했습니다. 소중한 의견 고마워요!')
      onSaved()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : '등록에 실패했습니다.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="건의함에 글쓰기"
      description="학교생활을 더 좋게 만드는 의견을 들려주세요."
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            취소
          </Button>
          <Button size="sm" onClick={submit} disabled={saving}>
            {saving ? '등록 중…' : '건의 등록'}
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <Field label="분류">
          <Select
            value={form.category}
            onChange={(event) => patch('category', event.target.value as SuggestionCategory)}
          >
            {SUGGESTION_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="제목" required>
          <TextInput
            value={form.title}
            placeholder="예) 급식실 급수대에 컵걸이를 설치해 주세요"
            onChange={(event) => patch('title', event.target.value)}
          />
        </Field>

        <Field label="내용" required>
          <TextArea
            value={form.content}
            placeholder="불편한 점과 바라는 점을 적어 주세요."
            onChange={(event) => patch('content', event.target.value)}
          />
        </Field>

        <div className="rounded-xl border border-slate-200 p-3">
          <span className="mb-2 block text-[12px] font-semibold text-slate-600">작성자 표시</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => patch('anonymous', false)}
              className={classNames(
                'rounded-lg border px-3 py-2 text-[12.5px] font-semibold transition',
                !form.anonymous
                  ? 'border-forest-400 bg-mint-100 text-forest-900'
                  : 'border-slate-200 text-slate-500 hover:border-forest-200',
              )}
            >
              학년 · 닉네임
            </button>
            <button
              onClick={() => patch('anonymous', true)}
              className={classNames(
                'rounded-lg border px-3 py-2 text-[12.5px] font-semibold transition',
                form.anonymous
                  ? 'border-forest-400 bg-mint-100 text-forest-900'
                  : 'border-slate-200 text-slate-500 hover:border-forest-200',
              )}
            >
              익명으로
            </button>
          </div>
          {!form.anonymous && (
            <div className="mt-2.5 grid grid-cols-2 gap-2">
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
              <TextInput
                value={form.nickname}
                placeholder="닉네임 (선택)"
                onChange={(event) => patch('nickname', event.target.value)}
              />
            </div>
          )}
        </div>

        <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5">
          <input
            type="checkbox"
            checked={form.secret}
            onChange={(event) => patch('secret', event.target.checked)}
            className="h-4 w-4 accent-forest-500"
          />
          <span className="text-[12.5px] text-forest-800">
            비밀글로 작성 <span className="text-[11px] text-slate-500">(내용은 학생회·선생님만 확인)</span>
          </span>
        </label>

        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
      </div>
    </Modal>
  )
}

export default function SuggestionsPage() {
  const { canManage } = useAuth()
  const { toast } = useToast()
  const [items, setItems] = useState<Suggestion[]>([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState<SuggestionStatus | 'all'>('all')
  const [category, setCategory] = useState<SuggestionCategory | 'all'>('all')
  const [formOpen, setFormOpen] = useState(false)

  const refresh = useCallback(async () => {
    try {
      setItems(await listSuggestions())
    } catch (err) {
      toast(err instanceof Error ? err.message : '건의함을 불러오지 못했습니다.', 'error')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const visible = useMemo(
    () =>
      items.filter((item) => {
        if (status !== 'all' && item.status !== status) return false
        if (category !== 'all' && item.category !== category) return false
        return true
      }),
    [items, status, category],
  )

  const counts = {
    total: items.length,
    reviewing: items.filter((item) => item.status === '검토중').length,
    done: items.filter((item) => item.status === '반영완료').length,
  }

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-700 via-forest-600 to-forest-500 px-5 py-5 text-white shadow-card">
        <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-ginkgo-300/20 blur-3xl" />
        <div className="relative">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-wide text-ginkgo-200">학생 참여</p>
              <h1 className="mt-1 text-xl font-bold">건의함</h1>
              <p className="mt-1 text-[12.5px] text-mint-200/90">
                익명으로도, 비밀글로도 편하게 의견을 남겨 주세요.
              </p>
            </div>
            <Button variant="white" size="sm" className="shrink-0" onClick={() => setFormOpen(true)}>
              <IconSend width={15} height={15} />
              건의하기
            </Button>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { label: '접수된 건의', value: counts.total },
              { label: '검토 중', value: counts.reviewing },
              { label: '반영 완료', value: counts.done },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl bg-white/10 px-3 py-2.5 ring-1 ring-white/10">
                <p className="text-[10.5px] text-mint-200">{stat.label}</p>
                <p className="mt-0.5 text-lg font-bold">
                  {stat.value}
                  <span className="ml-0.5 text-[11px] font-medium text-mint-200/75">건</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-3.5 shadow-card ring-1 ring-slate-100">
        <div className="flex gap-1.5">
          <Chip active={status === 'all'} onClick={() => setStatus('all')}>
            전체
          </Chip>
          <Chip active={status === '검토중'} onClick={() => setStatus('검토중')}>
            검토중
          </Chip>
          <Chip active={status === '반영완료'} onClick={() => setStatus('반영완료')}>
            반영완료
          </Chip>
        </div>
        <div className="no-scrollbar -mx-1 mt-2.5 flex gap-1.5 overflow-x-auto px-1">
          <Chip active={category === 'all'} onClick={() => setCategory('all')}>
            분류 전체
          </Chip>
          {SUGGESTION_CATEGORIES.map((value) => (
            <Chip key={value} active={category === value} onClick={() => setCategory(value)}>
              {value}
            </Chip>
          ))}
        </div>
      </section>

      <SectionHeading
        title="건의 목록"
        subtitle={
          canManage
            ? `${visible.length}건 · 학생회·선생님 권한으로 답변할 수 있습니다`
            : `${visible.length}건 · 익명으로도 작성할 수 있어요`
        }
        right={
          <Button variant="soft" size="sm" onClick={() => setFormOpen(true)}>
            <IconSend width={14} height={14} />
            건의하기
          </Button>
        }
      />

      {loading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/70 ring-1 ring-slate-100" />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<IconMail width={22} height={22} />}
          title="아직 건의가 없습니다"
          description="불편한 점이나 바라는 점을 남겨 주시면 학생회와 선생님이 확인합니다."
          action={
            <Button variant="soft" size="sm" onClick={() => setFormOpen(true)}>
              첫 건의 남기기
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {visible.map((item) => (
            <SuggestionCard key={item.id} item={item} canManage={canManage} onChanged={() => void refresh()} />
          ))}
        </div>
      )}

      <div className="flex items-start gap-2 rounded-xl bg-white px-3.5 py-3 text-[11px] leading-relaxed text-slate-500 ring-1 ring-slate-100">
        <IconCheck width={14} height={14} className="mt-0.5 shrink-0 text-forest-400" />
        <p>
          건의는 학생회와 담당 선생님이 확인합니다. 개인정보가 담긴 글은 <b>비밀글</b>로 남겨 주세요.
        </p>
      </div>

      <SuggestionFormModal open={formOpen} onClose={() => setFormOpen(false)} onSaved={() => void refresh()} />
    </div>
  )
}
