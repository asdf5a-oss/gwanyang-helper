import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../lib/auth'
import {
  answerLostFound,
  createLostFound,
  deleteLostFound,
  listLostFound,
  setLostFoundResolved,
} from '../lib/db'
import { uploadFile } from '../lib/files'
import type { LostFoundItem, LostFoundKind } from '../lib/types'
import { classNames, timeAgo } from '../lib/utils'
import {
  IconBox,
  IconCheck,
  IconImage,
  IconMail,
  IconPaperclip,
  IconPin,
  IconPlus,
  IconSearch,
  IconTrash,
  IconUser,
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

type Filter = 'all' | '찾아요' | '습득했어요' | '해결완료'

const FILTERS: Filter[] = ['all', '찾아요', '습득했어요', '해결완료']

const STORAGE_OPTIONS = ['교무실', '학생회실', '담임 선생님께 전달', '직접 전달']

function LostFoundCard({
  item,
  canManage,
  onAnswer,
  onResolve,
  onReopen,
  onDelete,
}: {
  item: LostFoundItem
  canManage: boolean
  onAnswer: (item: LostFoundItem) => void
  onResolve: (item: LostFoundItem) => void
  onReopen: (item: LostFoundItem) => void
  onDelete: (item: LostFoundItem) => void
}) {
  const isLost = item.kind === '찾아요'
  return (
    <article
      className={classNames(
        'flex flex-col overflow-hidden rounded-2xl bg-white shadow-card ring-1 ring-slate-100 transition hover:ring-forest-200',
        item.resolved && 'opacity-80',
      )}
    >
      <div className="flex flex-1 flex-col p-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={isLost ? 'gold' : 'purple'}>{item.kind}</Badge>
          {item.resolved && <Badge tone="green">해결완료</Badge>}
          <span className="ml-auto text-[10.5px] text-slate-400">{timeAgo(item.createdAt)}</span>
        </div>

        <h3 className="mt-2 text-[14.5px] font-bold leading-snug text-forest-900">{item.itemName}</h3>

        {item.photoUrl && (
          <img
            src={item.photoUrl}
            alt={item.itemName}
            className="mt-2 max-h-44 w-full rounded-xl object-cover ring-1 ring-slate-100"
          />
        )}
        <p className="mt-1.5 inline-flex items-start gap-1 text-[11.5px] text-slate-500">
          <IconPin width={13} height={13} className="mt-[1px] shrink-0" />
          <span className="line-clamp-2">
            {isLost ? '잃어버린 곳' : '보관 장소'} · {item.place}
          </span>
        </p>
        <p className="mt-1.5 line-clamp-3 whitespace-pre-line text-[12.5px] leading-relaxed text-slate-600">
          {item.description}
        </p>

        <div className="mt-2.5 space-y-1 rounded-xl bg-slate-50 px-2.5 py-2 text-[11px] text-slate-500">
          <p className="inline-flex items-center gap-1">
            <IconUser width={12} height={12} />
            {item.author}
          </p>
          {item.contact && (
            <p className="truncate">
              <span className="font-semibold text-forest-700">연락</span> · {item.contact}
            </p>
          )}
          {item.storage && (
            <p className="truncate">
              <span className="font-semibold text-forest-700">보관</span> · {item.storage}
            </p>
          )}
        </div>

        {item.answer && (
          <div className="mt-2.5 rounded-xl border border-mint-200 bg-mint-100/70 px-3 py-2.5">
            <p className="text-[10.5px] font-bold text-forest-700">📣 학생회 · 선생님 안내</p>
            <p className="mt-1 whitespace-pre-line text-[12px] leading-relaxed text-forest-800">
              {item.answer}
            </p>
          </div>
        )}

        <div className="mt-2.5 flex items-center gap-1.5">
          {item.resolved ? (
            canManage ? (
              <Button variant="ghost" size="sm" className="flex-1" onClick={() => onReopen(item)}>
                해결 완료 취소
              </Button>
            ) : (
              <span className="flex-1 text-center text-[11.5px] font-semibold text-forest-500">
                해결된 물건입니다
              </span>
            )
          ) : (
            <Button variant="soft" size="sm" className="flex-1" onClick={() => onResolve(item)}>
              <IconCheck width={14} height={14} />
              해결 완료
            </Button>
          )}
          {canManage && (
            <>
              <Button variant="soft" size="sm" onClick={() => onAnswer(item)}>
                <IconMail width={14} height={14} />
                {item.answer ? '답변 수정' : '답변'}
              </Button>
              <Button variant="danger" size="sm" onClick={() => onDelete(item)} aria-label="삭제">
                <IconTrash width={14} height={14} />
              </Button>
            </>
          )}
        </div>
      </div>
    </article>
  )
}

/* --------------------------- 분실물 답변 작성 -------------------------- */

function LostFoundAnswerModal({
  item,
  onClose,
  onSaved,
}: {
  item: LostFoundItem | null
  onClose: () => void
  onSaved: () => void
}) {
  const { toast } = useToast()
  const [draft, setDraft] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (item) setDraft(item.answer ?? '')
  }, [item])

  const save = async () => {
    if (!item) return
    if (!draft.trim()) {
      toast('안내 내용을 입력해 주세요.', 'error')
      return
    }
    setSaving(true)
    try {
      await answerLostFound(item.id, draft.trim())
      toast('답변을 등록했습니다. 학생 화면에 바로 보여요.')
      onSaved()
      onClose()
    } catch (err) {
      toast(err instanceof Error ? err.message : '답변 등록에 실패했습니다.', 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={Boolean(item)}
      onClose={onClose}
      title="📣 분실물 답변 작성"
      description={item ? `'${item.itemName}' 글에 남길 안내입니다.` : undefined}
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            취소
          </Button>
          <Button size="sm" onClick={save} disabled={saving}>
            {saving ? '등록 중…' : item?.answer ? '답변 수정' : '답변 등록'}
          </Button>
        </>
      }
    >
      <div className="space-y-2.5">
        <div className="rounded-xl bg-slate-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-slate-500">
          {item?.kind === '찾아요'
            ? '찾는 물건을 확인했다면 보관 장소·수령 방법을 알려 주세요.'
            : '주운 물건의 보관 장소와 수령 시간을 알려 주세요.'}
        </div>
        <TextArea
          value={draft}
          autoFocus
          placeholder="예) 학생회실에 보관 중이에요. 점심시간에 학생회실로 와서 확인해 주세요."
          onChange={(event) => setDraft(event.target.value)}
        />
        <p className="text-[10.5px] text-slate-400">
          답변을 남긴 뒤 카드의 ‘해결 완료’를 누르면 찾음(해결) 상태로 바뀝니다.
        </p>
      </div>
    </Modal>
  )
}

interface FormState {
  kind: LostFoundKind
  itemName: string
  place: string
  description: string
  author: string
  contact: string
  storage: string
}

const emptyForm = (): FormState => ({
  kind: '찾아요',
  itemName: '',
  place: '',
  description: '',
  author: '',
  contact: '',
  storage: '학생회실',
})

function LostFoundFormModal({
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
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string>('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const objectUrl = useRef<string>('')

  useEffect(() => {
    if (!open) return
    setForm(emptyForm())
    setFile(null)
    setError('')
    setPreview('')
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    objectUrl.current = ''
  }, [open])

  useEffect(
    () => () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    },
    [],
  )

  const patch = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }))

  const pickFile = (picked: File | null) => {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current)
    objectUrl.current = ''
    setFile(picked)
    if (picked) {
      const url = URL.createObjectURL(picked)
      objectUrl.current = url
      setPreview(url)
    } else {
      setPreview('')
    }
  }

  const submit = async () => {
    if (!form.itemName.trim()) return setError('물건 이름을 적어 주세요.')
    if (!form.place.trim()) return setError('장소를 적어 주세요.')
    if (!form.author.trim()) return setError('작성자(학년·반·이름 또는 닉네임)를 적어 주세요.')

    setSaving(true)
    setError('')
    try {
      let photoUrl = ''
      if (file) {
        const uploaded = await uploadFile(file)
        photoUrl = uploaded.url
      }
      await createLostFound({
        kind: form.kind,
        itemName: form.itemName.trim(),
        place: form.place.trim(),
        description: form.description.trim(),
        photoUrl: photoUrl || undefined,
        author: form.author.trim(),
        contact: form.contact.trim() || undefined,
        storage: form.kind === '습득했어요' ? form.storage || undefined : undefined,
      })
      toast('분실물을 등록했습니다.')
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
      title="분실물 등록"
      description="찾는 물건과 주운 물건을 함께 나눠요."
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            취소
          </Button>
          <Button size="sm" onClick={submit} disabled={saving}>
            {saving ? '등록 중…' : '등록하기'}
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <div>
          <span className="mb-1.5 block text-[12px] font-semibold text-slate-600">종류</span>
          <div className="grid grid-cols-2 gap-2">
            {(['찾아요', '습득했어요'] as LostFoundKind[]).map((kind) => (
              <button
                key={kind}
                onClick={() => patch('kind', kind)}
                className={classNames(
                  'rounded-xl border px-3 py-2.5 text-left transition',
                  form.kind === kind
                    ? 'border-forest-400 bg-mint-100 ring-2 ring-mint-200'
                    : 'border-slate-200 bg-white hover:border-forest-200',
                )}
              >
                <span className="block text-[13px] font-bold text-forest-900">{kind}</span>
                <span className="mt-0.5 block text-[10.5px] text-slate-500">
                  {kind === '찾아요' ? '잃어버린 물건을 찾습니다' : '주운 물건을 알립니다'}
                </span>
              </button>
            ))}
          </div>
        </div>

        <Field label="물건 이름" required>
          <TextInput
            value={form.itemName}
            placeholder="예) 검정색 필통 (스누피 스티커)"
            onChange={(event) => patch('itemName', event.target.value)}
          />
        </Field>

        <Field
          label={form.kind === '찾아요' ? '어디서 잃어버렸어요?' : '어디에 뒀습니다 (보관 장소)'}
          required
        >
          <TextInput
            value={form.place}
            placeholder={form.kind === '찾아요' ? '예) 3층 복도, 급식실 입구' : '예) 체육관 벤치 아래'}
            onChange={(event) => patch('place', event.target.value)}
          />
        </Field>

        <Field label="설명">
          <TextArea
            value={form.description}
            placeholder="색깔, 특징, 잃어버린 시간 등을 적어 주세요."
            onChange={(event) => patch('description', event.target.value)}
          />
        </Field>

        <div>
          <span className="mb-1.5 block text-[12px] font-semibold text-slate-600">사진 첨부</span>
          {preview ? (
            <div className="relative overflow-hidden rounded-xl">
              <img src={preview} alt="첨부 미리보기" className="h-40 w-full object-cover" />
              <button
                onClick={() => pickFile(null)}
                className="absolute right-2 top-2 rounded-full bg-forest-900/70 p-1.5 text-white"
                aria-label="사진 삭제"
              >
                <IconX width={14} height={14} />
              </button>
            </div>
          ) : (
            <label className="flex cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50 py-6 text-slate-400 transition hover:border-forest-300 hover:bg-forest-50">
              <IconImage width={22} height={22} />
              <span className="text-[11.5px] font-semibold">사진 선택 (선택)</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => pickFile(event.target.files?.[0] ?? null)}
              />
            </label>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="작성자" required>
            <TextInput
              value={form.author}
              placeholder="예) 2학년 김OO"
              onChange={(event) => patch('author', event.target.value)}
            />
          </Field>
          <Field label="연락 방법" hint="선택">
            <TextInput
              value={form.contact}
              placeholder="예) 2-4반 반장에게"
              onChange={(event) => patch('contact', event.target.value)}
            />
          </Field>
        </div>

        {form.kind === '습득했어요' && (
          <Field label="보관 장소 안내">
            <Select value={form.storage} onChange={(event) => patch('storage', event.target.value)}>
              {STORAGE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </Select>
          </Field>
        )}

        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
      </div>
    </Modal>
  )
}

export default function LostFoundPage() {
  const { canManage } = useAuth()
  const { toast } = useToast()
  const [items, setItems] = useState<LostFoundItem[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [answering, setAnswering] = useState<LostFoundItem | null>(null)

  const refresh = useCallback(async () => {
    try {
      setItems(await listLostFound())
    } catch (err) {
      toast(err instanceof Error ? err.message : '분실물을 불러오지 못했습니다.', 'error')
    } finally {
      setLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter((item) => {
      if (filter === '해결완료' && !item.resolved) return false
      if ((filter === '찾아요' || filter === '습득했어요') && (item.resolved || item.kind !== filter))
        return false
      if (!q) return true
      return [item.itemName, item.place, item.description, item.author]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [items, filter, query])

  const counts = {
    lost: items.filter((item) => item.kind === '찾아요' && !item.resolved).length,
    found: items.filter((item) => item.kind === '습득했어요' && !item.resolved).length,
    resolved: items.filter((item) => item.resolved).length,
  }

  const resolve = async (item: LostFoundItem) => {
    try {
      await setLostFoundResolved(item.id, true)
      toast('해결 완료로 표시했습니다.')
      void refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : '변경에 실패했습니다.', 'error')
    }
  }

  const reopen = async (item: LostFoundItem) => {
    try {
      await setLostFoundResolved(item.id, false)
      toast('다시 진행 중으로 바꿨습니다.', 'info')
      void refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : '변경에 실패했습니다.', 'error')
    }
  }

  const remove = async (item: LostFoundItem) => {
    if (!window.confirm(`'${item.itemName}' 글을 삭제할까요?`)) return
    try {
      await deleteLostFound(item.id)
      toast('삭제했습니다.')
      void refresh()
    } catch (err) {
      toast(err instanceof Error ? err.message : '삭제에 실패했습니다.', 'error')
    }
  }

  return (
    <div className="space-y-4">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-700 via-forest-600 to-forest-500 px-5 py-5 text-white shadow-card">
        <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-ginkgo-300/20 blur-3xl" />
        <div className="relative">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-wide text-ginkgo-200">분실물 센터</p>
              <h1 className="mt-1 text-xl font-bold">분실물 찾기</h1>
              <p className="mt-1 text-[12.5px] text-mint-200/90">
                잃어버린 물건과 주운 물건을 한눈에 확인하세요.
              </p>
            </div>
            <Button variant="white" size="sm" className="shrink-0" onClick={() => setFormOpen(true)}>
              <IconPlus width={15} height={15} />
              등록
            </Button>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { label: '찾고 있어요', value: counts.lost },
              { label: '주웠어요', value: counts.found },
              { label: '해결완료', value: counts.resolved },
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
          {FILTERS.map((value) => (
            <Chip key={value} active={filter === value} onClick={() => setFilter(value)}>
              {value === 'all' ? '전체' : value}
            </Chip>
          ))}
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
            placeholder="물건 이름·장소로 검색"
            className="h-10 w-full rounded-xl bg-slate-50 pl-9 pr-3 text-[13px] text-forest-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-mint-200"
          />
        </div>
      </section>

      <div className="flex items-center justify-between px-0.5">
        <SectionHeading title={filter === 'all' ? '전체 분실물' : filter} subtitle={`${visible.length}건`} />
        <span className="mb-3 hidden items-center gap-1 text-[11px] text-slate-400 sm:flex">
          <IconPaperclip width={12} height={12} /> 사진을 누르면 등록 화면 없이 바로 확인할 수 있어요
        </span>
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {[0, 1].map((key) => (
            <div key={key} className="h-64 animate-pulse rounded-2xl bg-white/70 ring-1 ring-slate-100" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<IconBox width={22} height={22} />}
          title="해당하는 분실물이 없습니다"
          description="다른 탭을 확인하거나, 새 글을 등록해 알려 보세요."
          action={
            <Button variant="soft" size="sm" onClick={() => setFormOpen(true)}>
              <IconPlus width={14} height={14} />
              분실물 등록
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {visible.map((item) => (
            <LostFoundCard
              key={item.id}
              item={item}
              canManage={canManage}
              onAnswer={setAnswering}
              onResolve={resolve}
              onReopen={reopen}
              onDelete={remove}
            />
          ))}
        </div>
      )}

      <p className="rounded-xl bg-mint-100/70 px-3.5 py-3 text-[11px] leading-relaxed text-forest-700">
        습득한 물건은 <b>교무실</b> 또는 <b>학생회실</b>에 맡겨 주세요. 사진과 특징을 자세히 적으면
        주인을 찾기 쉬워요.
      </p>

      <LostFoundFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => void refresh()}
      />

      <LostFoundAnswerModal
        item={answering}
        onClose={() => setAnswering(null)}
        onSaved={() => void refresh()}
      />
    </div>
  )
}
