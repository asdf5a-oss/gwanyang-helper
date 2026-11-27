import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from '../lib/auth'
import { deleteCouncilPost, listCouncilPosts, saveCouncilPost } from '../lib/db'
import {
  COUNCIL_CATEGORIES,
  COUNCIL_STATUSES,
  type CouncilCategory,
  type CouncilPost,
  type CouncilStatus,
} from '../lib/types'
import { classNames, ddayInfo, formatDate, timeAgo, todayISO, todayLabel } from '../lib/utils'
import {
  IconCalendar,
  IconEdit,
  IconMegaphone,
  IconPlus,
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

const statusTone: Record<CouncilStatus, 'gold' | 'green' | 'gray'> = {
  예정: 'gold',
  '진행 중': 'green',
  완료: 'gray',
}

interface FormState {
  title: string
  content: string
  category: CouncilCategory
  status: CouncilStatus
  eventDate: string
  author: string
}

const emptyForm = (): FormState => ({
  title: '',
  content: '',
  category: '공지',
  status: '예정',
  eventDate: '',
  author: '학생회',
})

function CouncilFormModal({
  open,
  editing,
  onClose,
  onSaved,
}: {
  open: boolean
  editing: CouncilPost | null
  onClose: () => void
  onSaved: () => void
}) {
  const { toast } = useToast()
  const [form, setForm] = useState<FormState>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setError('')
    if (editing) {
      setForm({
        title: editing.title,
        content: editing.content,
        category: editing.category,
        status: editing.status,
        eventDate: editing.eventDate ?? '',
        author: editing.author,
      })
    } else {
      setForm(emptyForm())
    }
  }, [open, editing])

  const patch = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const submit = async () => {
    if (!form.title.trim()) return setError('제목을 입력해 주세요.')
    if (!form.content.trim()) return setError('내용을 입력해 주세요.')
    setSaving(true)
    setError('')
    try {
      await saveCouncilPost(
        {
          title: form.title.trim(),
          content: form.content.trim(),
          category: form.category,
          status: form.status,
          eventDate: form.eventDate || undefined,
          author: form.author.trim() || '학생회',
        },
        editing?.id,
      )
      toast(editing ? '학생회 소식을 수정했습니다.' : '학생회 소식을 올렸습니다.')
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
      title={editing ? '학생회 소식 수정' : '학생회 소식 작성'}
      description="행사·공지·활동을 학생들에게 알려 주세요."
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            취소
          </Button>
          <Button size="sm" onClick={submit} disabled={saving}>
            {saving ? '저장 중…' : editing ? '수정 저장' : '게시하기'}
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <Field label="제목" required>
          <TextInput
            value={form.title}
            placeholder="예) 제2회 관양중 체육대회 안내"
            onChange={(event) => patch('title', event.target.value)}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="분류">
            <Select
              value={form.category}
              onChange={(event) => patch('category', event.target.value as CouncilCategory)}
            >
              {COUNCIL_CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="상태">
            <Select
              value={form.status}
              onChange={(event) => patch('status', event.target.value as CouncilStatus)}
            >
              {COUNCIL_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="행사·공지 날짜" hint="날짜가 있으면 '다가오는 일정'에 표시됩니다.">
          <TextInput
            type="date"
            value={form.eventDate}
            onChange={(event) => patch('eventDate', event.target.value)}
          />
        </Field>
        <Field label="내용" required>
          <TextArea
            value={form.content}
            placeholder="일시, 장소, 참여 방법 등을 적어 주세요."
            onChange={(event) => patch('content', event.target.value)}
          />
        </Field>
        <Field label="작성자">
          <TextInput
            value={form.author}
            placeholder="예) 학생회 기획부"
            onChange={(event) => patch('author', event.target.value)}
          />
        </Field>
        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
      </div>
    </Modal>
  )
}

function CouncilCard({
  post,
  canManage,
  onEdit,
  onDelete,
  onStatusChange,
}: {
  post: CouncilPost
  canManage: boolean
  onEdit: (post: CouncilPost) => void
  onDelete: (post: CouncilPost) => void
  onStatusChange: (post: CouncilPost, status: CouncilStatus) => void
}) {
  return (
    <article className="rounded-2xl bg-white p-4 shadow-card ring-1 ring-slate-100 transition hover:ring-forest-200">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="brand">{post.category}</Badge>
        <Badge tone={statusTone[post.status]}>{post.status}</Badge>
        {post.eventDate && (
          <span className="ml-auto inline-flex items-center gap-1 text-[11.5px] text-slate-500">
            <IconCalendar width={13} height={13} />
            {formatDate(post.eventDate)}
          </span>
        )}
      </div>
      <h3 className="mt-2 text-[15px] font-bold leading-snug text-forest-900">{post.title}</h3>
      <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-slate-600">
        {post.content}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-slate-400">
        <span className="inline-flex items-center gap-1">
          <IconUser width={13} height={13} />
          {post.author}
        </span>
        <span>{timeAgo(post.createdAt)}</span>
      </div>

      {canManage && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
          <select
            value={post.status}
            onChange={(event) => onStatusChange(post, event.target.value as CouncilStatus)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[12px] font-semibold text-forest-800 focus:border-forest-400 focus:outline-none"
          >
            {COUNCIL_STATUSES.map((status) => (
              <option key={status} value={status}>
                상태: {status}
              </option>
            ))}
          </select>
          <div className="ml-auto flex items-center gap-1">
            <Button variant="ghost" size="sm" onClick={() => onEdit(post)}>
              <IconEdit width={14} height={14} />
              수정
            </Button>
            <Button variant="danger" size="sm" onClick={() => onDelete(post)}>
              <IconTrash width={14} height={14} />
              삭제
            </Button>
          </div>
        </div>
      )}
    </article>
  )
}

export default function CouncilPage() {
  const { canManage } = useAuth()
  const { toast } = useToast()
  const [posts, setPosts] = useState<CouncilPost[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<CouncilStatus | 'all'>('all')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<CouncilPost | null>(null)

  const refresh = useCallback(async () => {
    try {
      setPosts(await listCouncilPosts())
    } catch (err) {
      toast(err instanceof Error ? err.message : '학생회 소식을 불러오지 못했습니다.', 'error')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const today = todayISO()

  const upcomingEvents = useMemo(
    () =>
      posts
        .filter((post) => post.eventDate && post.eventDate >= today && post.status !== '완료')
        .sort((a, b) => (a.eventDate ?? '').localeCompare(b.eventDate ?? ''))
        .slice(0, 3),
    [posts, today],
  )

  const visible = useMemo(
    () => (filter === 'all' ? posts : posts.filter((post) => post.status === filter)),
    [posts, filter],
  )

  const counts = {
    ongoing: posts.filter((post) => post.status === '진행 중').length,
    planned: posts.filter((post) => post.status === '예정').length,
    done: posts.filter((post) => post.status === '완료').length,
  }

  const handleDelete = async (post: CouncilPost) => {
    if (!window.confirm(`'${post.title}' 소식을 삭제할까요?`)) return
    try {
      await deleteCouncilPost(post.id)
      toast('삭제했습니다.')
      void refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : '삭제에 실패했습니다.', 'error')
    }
  }

  const handleStatus = async (post: CouncilPost, status: CouncilStatus) => {
    try {
      await saveCouncilPost(
        {
          title: post.title,
          content: post.content,
          category: post.category,
          status,
          eventDate: post.eventDate,
          author: post.author,
        },
        post.id,
      )
      toast(`상태를 '${status}'(으)로 바꿨습니다.`)
      void refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : '상태 변경에 실패했습니다.', 'error')
    }
  }

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-700 via-forest-600 to-forest-500 px-5 py-5 text-white shadow-card">
        <div className="pointer-events-none absolute -right-12 -top-14 h-48 w-48 rounded-full bg-ginkgo-300/20 blur-3xl" />
        <div className="relative">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-wide text-ginkgo-200">{todayLabel()}</p>
              <h1 className="mt-1 text-xl font-bold">학생회</h1>
              <p className="mt-1 text-[12.5px] text-mint-200/90">학생회가 하는 일과 다가오는 행사 소식</p>
            </div>
            {canManage && (
              <Button
                variant="white"
                size="sm"
                className="shrink-0"
                onClick={() => {
                  setEditing(null)
                  setFormOpen(true)
                }}
              >
                <IconPlus width={15} height={15} />
                글쓰기
              </Button>
            )}
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { label: '진행 중', value: counts.ongoing },
              { label: '예정', value: counts.planned },
              { label: '완료', value: counts.done },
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

      {upcomingEvents.length > 0 && (
        <section>
          <SectionHeading title="다가오는 일정" subtitle="가장 가까운 행사부터" />
          <div className="no-scrollbar -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1">
            {upcomingEvents.map((post) => {
              const info = ddayInfo(post.eventDate ?? today)
              return (
                <div
                  key={post.id}
                  className="w-[220px] shrink-0 rounded-2xl bg-white p-3.5 shadow-card ring-1 ring-slate-100"
                >
                  <div className="flex items-center justify-between">
                    <Badge tone="mint">{post.category}</Badge>
                    <span
                      className={classNames(
                        'rounded-full px-2 py-0.5 text-[10.5px] font-bold',
                        info.tone === 'urgent'
                          ? 'bg-rose-600 text-white'
                          : info.tone === 'soon'
                            ? 'bg-ginkgo-400 text-forest-900'
                            : 'bg-mint-200 text-forest-600',
                      )}
                    >
                      {info.label}
                    </span>
                  </div>
                  <p className="mt-2 line-clamp-2 text-[13.5px] font-bold leading-snug text-forest-900">
                    {post.title}
                  </p>
                  <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <IconCalendar width={12} height={12} />
                    {formatDate(post.eventDate)}
                  </p>
                </div>
              )
            })}
          </div>
        </section>
      )}

      <section className="space-y-3">
        <div className="flex items-center gap-1.5">
          <Chip active={filter === 'all'} onClick={() => setFilter('all')}>
            전체
          </Chip>
          {COUNCIL_STATUSES.map((status) => (
            <Chip key={status} active={filter === status} onClick={() => setFilter(status)}>
              {status}
            </Chip>
          ))}
        </div>

        {loading ? (
          <div className="h-36 animate-pulse rounded-2xl bg-white/70 ring-1 ring-slate-100" />
        ) : visible.length === 0 ? (
          <EmptyState
            icon={<IconMegaphone width={22} height={22} />}
            title="아직 올라온 소식이 없습니다"
            description={canManage ? '첫 소식을 작성해 학생들에게 알려 주세요.' : '학생회가 소식을 올리면 이곳에서 볼 수 있어요.'}
            action={
              canManage ? (
                <Button
                  variant="soft"
                  size="sm"
                  onClick={() => {
                    setEditing(null)
                    setFormOpen(true)
                  }}
                >
                  <IconPlus width={14} height={14} />
                  소식 작성
                </Button>
              ) : undefined
            }
          />
        ) : (
          visible.map((post) => (
            <CouncilCard
              key={post.id}
              post={post}
              canManage={canManage}
              onEdit={(target) => {
                setEditing(target)
                setFormOpen(true)
              }}
              onDelete={handleDelete}
              onStatusChange={handleStatus}
            />
          ))
        )}
      </section>

      {canManage && (
        <div className="flex justify-center">
          <Button variant="ghost" size="sm" onClick={() => { setEditing(null); setFormOpen(true) }}>
            <IconPlus width={14} height={14} />
            학생회 소식 작성
          </Button>
        </div>
      )}

      <CouncilFormModal
        open={formOpen}
        editing={editing}
        onClose={() => setFormOpen(false)}
        onSaved={() => void refresh()}
      />
    </div>
  )
}
