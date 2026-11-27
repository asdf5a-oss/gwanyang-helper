import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  IconCheck,
  IconChevron,
  IconInfo,
  IconMeal,
  IconPlus,
  IconShield,
  IconTrash,
  IconUser,
} from '../components/icons'
import {
  Badge,
  Button,
  Chip,
  EmptyState,
  Field,
  Modal,
  SectionHeading,
  TextArea,
  TextInput,
} from '../components/ui'
import { useToast } from '../components/Toast'
import { useAuth } from '../lib/auth'
import {
  createMealRequest,
  deleteMealRequest,
  getVoterId,
  listMealRequests,
  listMealRequestVotes,
  listMealVotes,
  saveMealVote,
  updateMealRequestStatus,
  voteMealRequest,
} from '../lib/db'
import {
  ALLERGENS,
  addDays,
  currentWeekSelection,
  dayTab,
  formatWeekRange,
  loadMeals,
  mealDateLabel,
  todayISO,
  weekDates,
  weekRelationLabel,
  type Meal,
} from '../lib/meals'
import {
  MEAL_RATINGS,
  MEAL_RATING_META,
  MEAL_REQUEST_STATUSES,
  type MealRating,
  type MealRequest,
  type MealRequestStatus,
  type MealRequestVote,
  type MealVote,
} from '../lib/types'
import { classNames, parseDate, timeAgo, toISODate } from '../lib/utils'

const statusTone: Record<MealRequestStatus, 'gray' | 'gold' | 'green'> = {
  검토중: 'gray',
  '영양사님 전달': 'gold',
  '식단 반영': 'green',
}

const medalStyle = [
  'bg-ginkgo-400 text-forest-900 ring-2 ring-ginkgo-200',
  'bg-slate-200 text-slate-700 ring-2 ring-slate-100',
  'bg-[#E7C39A] text-[#5B3A16] ring-2 ring-[#F6E7D5]',
]

/* ------------------------------------------------------------------ */
/* 희망 메뉴 카드                                                      */
/* ------------------------------------------------------------------ */

function MealRequestCard({
  item,
  rank,
  votes,
  voted,
  canManage,
  onVote,
  onStatus,
  onDelete,
}: {
  item: MealRequest
  rank: number
  votes: number
  voted: boolean
  canManage: boolean
  onVote: (item: MealRequest) => void
  onStatus: (item: MealRequest, status: MealRequestStatus) => void
  onDelete: (item: MealRequest) => void
}) {
  const medal = votes > 0 && rank <= 3

  return (
    <article className="rounded-2xl bg-white p-3.5 shadow-card ring-1 ring-slate-100">
      <div className="flex items-stretch gap-3">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-1.5">
            <span
              className={classNames(
                'flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10.5px] font-bold',
                medal ? medalStyle[rank - 1] : 'bg-slate-100 text-slate-500',
              )}
              aria-label={`${rank}위`}
            >
              {medal ? `${rank}위` : rank}
            </span>
            <Badge tone={statusTone[item.status]}>{item.status}</Badge>
            <span className="ml-auto shrink-0 text-[10.5px] text-slate-400">{timeAgo(item.createdAt)}</span>
          </div>

          <h3 className="mt-1.5 truncate text-[14.5px] font-bold leading-snug text-forest-900">
            {item.menu}
          </h3>
          {item.reason && (
            <p className="mt-0.5 line-clamp-2-safe text-[12px] leading-relaxed text-slate-500">
              {item.reason}
            </p>
          )}
          <p className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-400">
            <IconUser width={12} height={12} />
            {item.nickname ?? '익명'}
          </p>
        </div>

        <button
          onClick={() => onVote(item)}
          disabled={voted}
          aria-pressed={voted}
          aria-label={voted ? `${item.menu} 투표 완료` : `${item.menu} 원해요 투표`}
          className={classNames(
            'flex w-[62px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-2xl border transition',
            voted
              ? 'cursor-default border-forest-600 bg-forest-700 text-white'
              : 'border-mint-200 bg-mint-100 text-forest-700 hover:bg-mint-200 active:scale-[0.98]',
          )}
        >
          {voted ? (
            <IconCheck width={17} height={17} className="text-ginkgo-300" />
          ) : (
            <span className="text-[16px] leading-none">👍</span>
          )}
          <span className="text-[13px] font-bold leading-tight">{votes}</span>
          <span
            className={classNames(
              'text-[9.5px] font-semibold',
              voted ? 'text-mint-200' : 'text-forest-600/80',
            )}
          >
            {voted ? '투표함' : '원해요'}
          </span>
        </button>
      </div>

      {canManage && (
        <div className="mt-2.5 flex items-center gap-2 border-t border-slate-100 pt-2.5">
          <span className="text-[11px] font-semibold text-slate-500">상태</span>
          <select
            value={item.status}
            onChange={(event) => onStatus(item, event.target.value as MealRequestStatus)}
            className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-[11.5px] font-semibold text-forest-800 focus:border-forest-400 focus:outline-none"
          >
            {MEAL_REQUEST_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
          <span className="ml-auto text-[10.5px] text-slate-400">관리자 모드</span>
          <button
            onClick={() => onDelete(item)}
            aria-label={`${item.menu} 삭제`}
            className="rounded-lg p-1.5 text-rose-500 transition hover:bg-rose-50"
          >
            <IconTrash width={15} height={15} />
          </button>
        </div>
      )}
    </article>
  )
}

/* ------------------------------------------------------------------ */
/* 희망 메뉴 신청 모달                                                 */
/* ------------------------------------------------------------------ */

function RequestFormModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  onSaved: () => void
}) {
  const { toast } = useToast()
  const [menu, setMenu] = useState('')
  const [reason, setReason] = useState('')
  const [anonymous, setAnonymous] = useState(true)
  const [nickname, setNickname] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return
    setMenu('')
    setReason('')
    setAnonymous(true)
    setNickname('')
    setError('')
  }, [open])

  const submit = async () => {
    if (!menu.trim()) return setError('먹고 싶은 메뉴 이름을 적어 주세요.')
    if (!anonymous && !nickname.trim()) return setError('닉네임을 적거나 익명을 선택해 주세요.')
    setSaving(true)
    setError('')
    try {
      await createMealRequest({
        menu: menu.trim(),
        reason: reason.trim(),
        nickname: anonymous ? null : nickname.trim(),
      })
      toast('희망 메뉴를 신청했어요. 친구들에게 투표를 부탁해 보세요!')
      onSaved()
      onClose()
    } catch (err) {
      setError(err instanceof Error ? err.message : '신청에 실패했습니다.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="희망 급식 메뉴 신청"
      description="먹고 싶은 메뉴를 올리면 친구들이 투표로 함께 모아 줍니다."
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            취소
          </Button>
          <Button size="sm" onClick={submit} disabled={saving}>
            {saving ? '신청 중…' : '신청하기'}
          </Button>
        </>
      }
    >
      <div className="space-y-3.5">
        <Field label="먹고 싶은 메뉴" required>
          <TextInput
            value={menu}
            maxLength={40}
            placeholder="예) 치즈 떡볶이"
            onChange={(event) => {
              setMenu(event.target.value)
              setError('')
            }}
          />
        </Field>

        <Field label="한줄 이유 · 설명" hint="왜 급식으로 나오면 좋을지 한 줄로 알려 주세요.">
          <TextArea
            value={reason}
            maxLength={100}
            placeholder="예) 매콤한 떡볶이에 치즈가 듬뿍 올라간 게 먹고 싶어요."
            className="min-h-[76px]"
            onChange={(event) => setReason(event.target.value)}
          />
        </Field>

        <div className="rounded-xl border border-slate-200 p-3">
          <span className="mb-2 block text-[12px] font-semibold text-slate-600">작성자 표시</span>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setAnonymous(true)}
              className={classNames(
                'rounded-lg border px-3 py-2 text-[12.5px] font-semibold transition',
                anonymous
                  ? 'border-forest-400 bg-mint-100 text-forest-900'
                  : 'border-slate-200 text-slate-500 hover:border-forest-200',
              )}
            >
              익명으로
            </button>
            <button
              onClick={() => setAnonymous(false)}
              className={classNames(
                'rounded-lg border px-3 py-2 text-[12.5px] font-semibold transition',
                !anonymous
                  ? 'border-forest-400 bg-mint-100 text-forest-900'
                  : 'border-slate-200 text-slate-500 hover:border-forest-200',
              )}
            >
              닉네임으로
            </button>
          </div>
          {!anonymous && (
            <TextInput
              value={nickname}
              maxLength={16}
              placeholder="닉네임 (예: 2-3 떡볶이러버)"
              className="mt-2.5"
              onChange={(event) => setNickname(event.target.value)}
            />
          )}
        </div>

        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
      </div>
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* 페이지                                                              */
/* ------------------------------------------------------------------ */

export default function MealsPage() {
  const { canManage } = useAuth()
  const { toast } = useToast()
  const initial = useMemo(() => currentWeekSelection(), [])
  const voterId = useMemo(() => getVoterId(), [])

  const [weekStart, setWeekStart] = useState(initial.monday)
  const [selected, setSelected] = useState(initial.selected)
  const [meals, setMeals] = useState<Meal[]>([])
  const [live, setLive] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [votes, setVotes] = useState<MealVote[]>([])
  const [voting, setVoting] = useState(false)
  const [requests, setRequests] = useState<MealRequest[]>([])
  const [requestVotes, setRequestVotes] = useState<MealRequestVote[]>([])
  const [requestsLoading, setRequestsLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<MealRequestStatus | 'all'>('all')
  const [formOpen, setFormOpen] = useState(false)

  const days = useMemo(() => weekDates(weekStart), [weekStart])
  const today = todayISO()

  const selectedMeal = meals.find((meal) => meal.date === selected)
  const selectedVotes = votes.filter((vote) => vote.mealDate === selected)
  const myVote = selectedVotes.find((vote) => vote.voterId === voterId)?.rating
  const totalVotes = selectedVotes.length
  const ratingCounts = MEAL_RATINGS.reduce<Record<MealRating, number>>(
    (acc, rating) => {
      acc[rating] = selectedVotes.filter((vote) => vote.rating === rating).length
      return acc
    },
    { 최고예요: 0, 괜찮아요: 0, 아쉬워요: 0 },
  )

  const refreshVotes = useCallback(async (from: string, to: string) => {
    setVotes(await listMealVotes(from, to))
  }, [])

  const refreshRequests = useCallback(async () => {
    try {
      const [rows, requestVoteRows] = await Promise.all([
        listMealRequests(),
        listMealRequestVotes(),
      ])
      setRequests(rows)
      setRequestVotes(requestVoteRows)
    } catch (err) {
      toast(err instanceof Error ? err.message : '희망 메뉴를 불러오지 못했습니다.', 'error')
    } finally {
      setRequestsLoading(false)
    }
  }, [toast])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    const from = days[0]
    const to = days[4]
    void loadMeals(from, to)
      .then((result) => {
        if (cancelled) return
        setMeals(result.meals)
        setLive(result.live)
        setLoadError(result.error ?? '')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    void listMealVotes(from, to)
      .then((rows) => {
        if (!cancelled) setVotes(rows)
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          toast(err instanceof Error ? err.message : '급식 투표를 불러오지 못했습니다.', 'error')
        }
      })
    return () => {
      cancelled = true
    }
  }, [days, toast])

  useEffect(() => {
    void refreshRequests()
  }, [refreshRequests])

  const changeWeek = (offset: number) => {
    const nextMonday = toISODate(addDays(parseDate(weekStart), offset * 7))
    const nextDays = weekDates(nextMonday)
    setWeekStart(nextMonday)
    setSelected(nextDays.includes(today) ? today : nextDays[0])
    setLoadError('')
  }

  const castVote = async (rating: MealRating) => {
    if (!selectedMeal || voting || myVote) return
    setVoting(true)
    try {
      const created = await saveMealVote(selected, rating)
      await refreshVotes(days[0], days[4])
      toast(
        created
          ? `이 급식에 '${rating}'(으)로 투표했어요. 이 기기에서는 다시 바꿀 수 없어요.`
          : '이미 이 날 급식에 투표했어요.',
        created ? undefined : 'info',
      )
    } catch (err) {
      toast(err instanceof Error ? err.message : '투표에 실패했습니다.', 'error')
    } finally {
      setVoting(false)
    }
  }

  const voteForRequest = async (item: MealRequest) => {
    if (requestVotes.some((vote) => vote.requestId === item.id && vote.voterId === voterId)) return

    const optimistic: MealRequestVote = {
      id: `local-${item.id}-${Date.now()}`,
      requestId: item.id,
      voterId,
      createdAt: new Date().toISOString(),
    }
    setRequestVotes((rows) => [...rows, optimistic])

    try {
      const created = await voteMealRequest(item.id)
      if (!created) {
        setRequestVotes(await listMealRequestVotes())
        toast('이미 이 메뉴에 투표했어요.', 'info')
      }
    } catch (err) {
      setRequestVotes((rows) => rows.filter((row) => row.id !== optimistic.id))
      toast(err instanceof Error ? err.message : '투표에 실패했습니다.', 'error')
    }
  }

  const changeStatus = async (item: MealRequest, status: MealRequestStatus) => {
    try {
      await updateMealRequestStatus(item.id, status)
      setRequests((rows) => rows.map((row) => (row.id === item.id ? { ...row, status } : row)))
      toast(`'${item.menu}' 상태를 '${status}'(으)로 바꿨습니다.`)
    } catch (err) {
      toast(err instanceof Error ? err.message : '상태 변경에 실패했습니다.', 'error')
    }
  }

  const removeRequest = async (item: MealRequest) => {
    if (!window.confirm(`'${item.menu}' 신청을 삭제할까요?`)) return
    try {
      await deleteMealRequest(item.id)
      toast('희망 메뉴를 삭제했습니다.')
      await refreshRequests()
    } catch (err) {
      toast(err instanceof Error ? err.message : '삭제에 실패했습니다.', 'error')
    }
  }

  const voteCounts = useMemo(() => {
    const counts = new Map<string, number>()
    requestVotes.forEach((vote) => {
      counts.set(vote.requestId, (counts.get(vote.requestId) ?? 0) + 1)
    })
    return counts
  }, [requestVotes])

  const votedRequestIds = useMemo(
    () => new Set(requestVotes.filter((vote) => vote.voterId === voterId).map((vote) => vote.requestId)),
    [requestVotes, voterId],
  )

  const ranked = useMemo(
    () =>
      [...requests].sort(
        (a, b) =>
          (voteCounts.get(b.id) ?? 0) - (voteCounts.get(a.id) ?? 0) ||
          b.createdAt.localeCompare(a.createdAt),
      ),
    [requests, voteCounts],
  )
  const rankOf = useMemo(() => new Map(ranked.map((item, index) => [item.id, index + 1])), [ranked])
  const visibleRequests = ranked.filter(
    (item) => statusFilter === 'all' || item.status === statusFilter,
  )
  const totalRequestVotes = requestVotes.length

  return (
    <div className="space-y-4">
      {/* ---------- 상단 요약 ---------- */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-forest-700 via-forest-600 to-forest-500 px-5 py-5 text-white shadow-card">
        <div className="pointer-events-none absolute -right-10 -top-16 h-52 w-52 rounded-full bg-ginkgo-300/20 blur-3xl" />
        <div className="relative">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold tracking-wide text-ginkgo-200">
                경기도교육청 NEIS 자동 연동
              </p>
              <h1 className="mt-1 text-xl font-bold">급식 · 투표</h1>
              <p className="mt-1 text-[12.5px] leading-relaxed text-mint-200/90">
                오늘 급식 확인하고, 만족도와 먹고 싶은 메뉴를 투표로 모아요.
              </p>
            </div>
            <Button
              variant="white"
              size="sm"
              className="shrink-0 whitespace-nowrap"
              onClick={() => setFormOpen(true)}
            >
              <IconPlus width={15} height={15} />
              메뉴 신청
            </Button>
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2">
            {[
              { label: '이번 주 급식', value: meals.length, unit: '일' },
              { label: '이 날 투표', value: totalVotes, unit: '표' },
              { label: '희망 메뉴', value: requests.length, unit: '개' },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl bg-white/10 px-3 py-2.5 ring-1 ring-white/10">
                <p className="text-[10.5px] text-mint-200">{stat.label}</p>
                <p className="mt-0.5 text-lg font-bold">
                  {stat.value}
                  <span className="ml-0.5 text-[11px] font-medium text-mint-200/75">{stat.unit}</span>
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- 주간 선택 ---------- */}
      <section className="rounded-2xl bg-white p-3 shadow-card ring-1 ring-slate-100">
        <div className="flex items-center justify-between gap-1">
          <button
            onClick={() => changeWeek(-1)}
            aria-label="이전 주"
            className="rounded-full p-1.5 text-slate-400 transition hover:bg-forest-50 hover:text-forest-700"
          >
            <IconChevron width={18} height={18} className="rotate-180" />
          </button>
          <div className="min-w-0 text-center">
            <p className="truncate text-[13px] font-bold text-forest-900">
              {formatWeekRange(weekStart)}
              <span className="ml-1.5 text-[11.5px] font-semibold text-forest-500">
                {weekRelationLabel(weekStart)}
              </span>
            </p>
            <p className="mt-0.5 text-[10.5px] text-slate-400">관양중학교 중식 · 월~금</p>
          </div>
          <button
            onClick={() => changeWeek(1)}
            aria-label="다음 주"
            className="rounded-full p-1.5 text-slate-400 transition hover:bg-forest-50 hover:text-forest-700"
          >
            <IconChevron width={18} height={18} />
          </button>
        </div>

        <div className="mt-2.5 grid grid-cols-5 gap-1">
          {days.map((iso) => {
            const tab = dayTab(iso)
            const active = iso === selected
            const hasMeal = meals.some((meal) => meal.date === iso)
            const isToday = iso === today
            return (
              <button
                key={iso}
                onClick={() => setSelected(iso)}
                aria-pressed={active}
                className={classNames(
                  'relative flex flex-col items-center rounded-2xl py-2 transition',
                  active
                    ? 'bg-forest-700 text-white shadow-sm'
                    : 'bg-forest-50/70 text-forest-900 hover:bg-mint-100',
                )}
              >
                <span className={classNames('text-[10px] font-semibold', active ? 'text-mint-200' : 'text-slate-400')}>
                  {tab.weekday}
                </span>
                <span className="text-[15px] font-bold leading-tight">{tab.day}</span>
                <span
                  className={classNames(
                    'mt-0.5 h-1.5 w-1.5 rounded-full',
                    hasMeal ? (active ? 'bg-ginkgo-300' : 'bg-forest-400') : 'bg-transparent',
                  )}
                />
                {isToday && (
                  <span className="absolute -right-0.5 -top-1 rounded-full bg-ginkgo-400 px-1 text-[8px] font-bold leading-[13px] text-forest-900">
                    오늘
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </section>

      {/* ---------- 급식 식단 ---------- */}
      {loading ? (
        <div className="h-56 animate-pulse rounded-3xl bg-white/70 ring-1 ring-slate-100" />
      ) : !selectedMeal ? (
        <EmptyState
          icon={<IconMeal width={22} height={22} />}
          title="이 날은 급식 정보가 없어요"
          description="주말·방학·식단 미게시일 수 있어요. 다른 날짜나 다음 주를 확인해 보세요."
          action={
            <Button variant="soft" size="sm" onClick={() => setSelected(days[0])}>
              월요일부터 보기
            </Button>
          }
        />
      ) : (
        <section className="overflow-hidden rounded-3xl bg-white shadow-card ring-1 ring-slate-100">
          <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-forest-500">
                {mealDateLabel(selectedMeal.date)}
                {selectedMeal.date === today && ' · 오늘'}
              </p>
              <h2 className="text-[15px] font-bold text-forest-900">{selectedMeal.mealName}</h2>
            </div>
            <Badge tone={live ? 'green' : 'gold'}>
              <span
                className={classNames(
                  'h-1.5 w-1.5 rounded-full',
                  live ? 'bg-forest-500' : 'bg-ginkgo-500',
                )}
              />
              NEIS 자동 연동
            </Badge>
            {selectedMeal.calorie && <Badge tone="gold">{selectedMeal.calorie}</Badge>}
          </div>

          {!live && (
            <p
              className="flex items-start gap-1.5 bg-ginkgo-50 px-4 py-2 text-[10.5px] leading-relaxed text-ginkgo-700"
              title={loadError || undefined}
            >
              <IconInfo width={13} height={13} className="mt-0.5 shrink-0" />
              지금은 서버에 연결하지 못해 최근 저장된 NEIS 식단을 보여 주고 있어요.
            </p>
          )}

          <ul className="divide-y divide-slate-50">
            {selectedMeal.dishes.map((dish, index) => (
              <li key={`${dish.name}-${index}`} className="flex items-start gap-2.5 px-4 py-2.5">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-ginkgo-400" />
                <p className="min-w-0 flex-1 text-[13.5px] font-medium leading-snug text-forest-900">
                  {dish.name}
                </p>
                {dish.allergens.length > 0 && (
                  <span
                    className="mt-0.5 shrink-0 rounded-md bg-ginkgo-50 px-1.5 py-0.5 text-[10px] font-semibold text-ginkgo-700"
                    title={dish.allergens.map((code) => ALLERGENS[code]).join(' · ')}
                  >
                    {dish.allergens.join('·')}
                  </span>
                )}
              </li>
            ))}
          </ul>

          <details className="border-t border-slate-100 px-4 py-2.5">
            <summary className="cursor-pointer text-[11.5px] font-semibold text-forest-600 marker:text-ginkgo-500">
              알레르기 번호 안내
            </summary>
            <div className="mt-2 grid grid-cols-3 gap-x-2 gap-y-1 text-[10.5px] text-slate-500 sm:grid-cols-4">
              {Object.entries(ALLERGENS).map(([code, name]) => (
                <p key={code}>
                  <span className="font-bold text-ginkgo-700">{code}</span> {name}
                </p>
              ))}
            </div>
          </details>

          {selectedMeal.nutrition.length > 0 && (
            <details className="border-t border-slate-100 px-4 py-2.5">
              <summary className="cursor-pointer text-[11.5px] font-semibold text-forest-600 marker:text-ginkgo-500">
                영양 정보
              </summary>
              <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[10.5px] text-slate-500 sm:grid-cols-3">
                {selectedMeal.nutrition.map((line) => (
                  <p key={line}>{line}</p>
                ))}
              </div>
            </details>
          )}
        </section>
      )}

      {/* ---------- 만족도 투표 ---------- */}
      <section className="rounded-3xl bg-white p-4 shadow-card ring-1 ring-slate-100">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h2 className="text-[15px] font-bold text-forest-900">
              {selectedMeal ? `${mealDateLabel(selected)} 급식, 어땠어요?` : '급식 만족도 투표'}
            </h2>
            <p className="mt-0.5 text-[11.5px] text-slate-500">
              {totalVotes > 0 ? `${totalVotes}명 참여` : '첫 투표를 남겨 보세요'} · 날짜별로 모아요
            </p>
          </div>
          <Badge tone={myVote ? 'mint' : 'outline'}>
            {myVote
              ? selected === today
                ? '오늘 급식 투표 완료'
                : '이 날 투표 완료'
              : '아직 투표 전'}
          </Badge>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {MEAL_RATINGS.map((rating) => {
            const meta = MEAL_RATING_META[rating]
            const active = myVote === rating
            return (
              <button
                key={rating}
                onClick={() => castVote(rating)}
                disabled={!selectedMeal || voting || Boolean(myVote)}
                aria-pressed={active}
                title={myVote ? '이 기기에서는 이미 투표했어요' : undefined}
                className={classNames(
                  'flex flex-col items-center gap-0.5 rounded-2xl border px-1 py-2.5 transition disabled:cursor-not-allowed',
                  active
                    ? meta.active
                    : myVote
                      ? 'border-slate-200 bg-slate-50 text-slate-400 opacity-70'
                      : 'border-slate-200 bg-white text-forest-900 hover:border-forest-200 hover:bg-forest-50',
                )}
              >
                <span className="text-[19px] leading-none">{meta.emoji}</span>
                <span className="text-[12px] font-bold">{rating}</span>
                <span className="text-[9.5px] text-slate-400">{meta.hint}</span>
              </button>
            )
          })}
        </div>

        <div className="mt-3.5 space-y-2">
          {MEAL_RATINGS.map((rating) => {
            const meta = MEAL_RATING_META[rating]
            const count = ratingCounts[rating]
            const percent = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0
            return (
              <div key={rating} className="flex items-center gap-2">
                <span className="w-[54px] shrink-0 text-[11.5px] font-semibold text-slate-600">
                  {meta.emoji} {rating}
                </span>
                <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={classNames('h-full rounded-full transition-all duration-500', meta.bar)}
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <span className="w-9 shrink-0 text-right text-[11px] font-bold text-forest-800">
                  {count}표
                </span>
                <span className="w-8 shrink-0 text-right text-[10.5px] text-slate-400">{percent}%</span>
              </div>
            )
          })}
        </div>

        {myVote && (
          <p className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-mint-100 px-3 py-2 text-[11px] font-semibold text-forest-700 ring-1 ring-mint-200">
            <IconCheck width={13} height={13} />
            이 기기에서는 '{myVote}'(으)로 투표를 마쳤어요 · 한 번만 투표할 수 있어요
          </p>
        )}

        <p className="mt-3 flex items-start gap-1.5 rounded-xl bg-slate-50 px-3 py-2 text-[10.5px] leading-relaxed text-slate-500">
          <IconInfo width={13} height={13} className="mt-0.5 shrink-0 text-forest-400" />
          앱을 설치한 기기(브라우저·홈 화면 앱)마다 급식 날짜별로 딱 1표만 가능하고, 투표 후에는 바꿀 수
          없어요.
        </p>
      </section>

      {/* ---------- 희망 메뉴 ---------- */}
      <SectionHeading
        title="희망 급식 메뉴"
        subtitle={`${requests.length}개 신청 · 총 ${totalRequestVotes}표 · 득표순 자동 정렬 · 기기당 1표`}
        right={
          <Button
            variant="soft"
            size="sm"
            className="shrink-0 whitespace-nowrap"
            onClick={() => setFormOpen(true)}
          >
            <IconPlus width={14} height={14} />
            메뉴 신청
          </Button>
        }
      />

      <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
        <Chip active={statusFilter === 'all'} onClick={() => setStatusFilter('all')}>
          전체
        </Chip>
        {MEAL_REQUEST_STATUSES.map((status) => (
          <Chip key={status} active={statusFilter === status} onClick={() => setStatusFilter(status)}>
            {status}
          </Chip>
        ))}
      </div>

      {canManage && (
        <p className="flex items-center gap-1.5 rounded-xl bg-mint-100 px-3 py-2 text-[10.5px] leading-relaxed text-forest-700 ring-1 ring-mint-200">
          <IconShield width={14} height={14} className="shrink-0" />
          관리자 모드입니다. 희망 메뉴의 상태(검토중 · 영양사님 전달 · 식단 반영)를 바꾸거나 삭제할 수 있어요.
        </p>
      )}

      {requestsLoading ? (
        <div className="h-40 animate-pulse rounded-2xl bg-white/70 ring-1 ring-slate-100" />
      ) : visibleRequests.length === 0 ? (
        <EmptyState
          icon={<IconMeal width={22} height={22} />}
          title={statusFilter === 'all' ? '아직 신청된 메뉴가 없어요' : `'${statusFilter}' 메뉴가 없어요`}
          description="먹고 싶은 급식 메뉴를 신청하고 친구들과 함께 투표로 모아 보세요."
          action={
            <Button variant="soft" size="sm" onClick={() => setFormOpen(true)}>
              첫 메뉴 신청하기
            </Button>
          }
        />
      ) : (
        <div className="space-y-2.5">
          {visibleRequests.map((item) => (
            <MealRequestCard
              key={item.id}
              item={item}
              rank={rankOf.get(item.id) ?? 0}
              votes={voteCounts.get(item.id) ?? 0}
              voted={votedRequestIds.has(item.id)}
              canManage={canManage}
              onVote={(target) => void voteForRequest(target)}
              onStatus={(target, status) => void changeStatus(target, status)}
              onDelete={(target) => void removeRequest(target)}
            />
          ))}
        </div>
      )}

      <div className="flex items-start gap-2 rounded-xl bg-white px-3.5 py-3 text-[11px] leading-relaxed text-slate-500 ring-1 ring-slate-100">
        <IconInfo width={14} height={14} className="mt-0.5 shrink-0 text-forest-400" />
        <p>
          급식 식단은 경기도교육청 NEIS에서 자동으로 불러옵니다. 희망 메뉴 투표는 앱을 설치한
          기기마다 메뉴당 1표만 가능하고 취소할 수 없어요. 결과는 학생회·선생님이 확인해 급식 담당
          선생님께 전달해요.
        </p>
      </div>

      <RequestFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={() => void refreshRequests()}
      />
    </div>
  )
}
