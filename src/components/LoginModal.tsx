import { useEffect, useMemo, useState } from 'react'
import {
  DEMO_STUDENTS,
  roleEmoji,
  roleLabel,
  useAuth,
  type StudentProfile,
} from '../lib/auth'
import { dataMode, resetDemoData } from '../lib/db'
import { classNumbersOf, loadTimetable, type TimetableData } from '../lib/timetable'
import { GRADES, type Grade } from '../lib/types'
import { classNames } from '../lib/utils'
import { Badge, Button, Chip, Field, Modal, TextInput } from './ui'
import { useToast } from './Toast'

type PinRole = 'council' | 'teacher' | 'admin'
type Step = 'roles' | 'student' | 'pin' | 'edit'

/** 학교 전경·교표 — GitHub Pages 하위 경로에서도 찾을 수 있도록 배포 경로 기준 */
const CAMPUS_PHOTO = `${import.meta.env.BASE_URL}images/campus-photo-duotone.jpg`
const EMBLEM_SRC = `${import.meta.env.BASE_URL}icons/kwanyang-emblem.png`

/** 로그인 모달 상단 — 관양중학교 전경 배너 + 교표 + 반투명 그라데이션 */
function LoginBanner() {
  return (
    <div className="relative min-w-0 overflow-hidden">
      <div className="relative h-[118px] overflow-hidden bg-forest-800 sm:h-[136px]">
        <img
          src={CAMPUS_PHOTO}
          alt="관양중학교 전경"
          className="absolute inset-0 h-full w-full object-cover object-[64%_32%]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-forest-900/95 via-forest-900/55 to-forest-900/5" />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-900/60 via-transparent to-forest-900/20" />
        <div className="absolute inset-x-0 top-0 h-[2.5px] bg-gradient-to-r from-ginkgo-400 via-ginkgo-200/70 to-transparent" />

        <div className="absolute left-5 top-4">
          <p className="text-[13px] font-bold leading-none text-white drop-shadow-[0_1px_6px_rgba(10,46,34,0.6)]">
            관양중학교
          </p>
          <p className="mt-1 text-[8.5px] font-semibold tracking-[0.22em] text-ginkgo-200/90">
            GWANYANG MIDDLE SCHOOL
          </p>
        </div>

        <span className="absolute bottom-3 right-4 rounded-full bg-white/15 px-2.5 py-1 text-[9.5px] font-semibold text-white/90 ring-1 ring-white/20 backdrop-blur-[2px]">
          교훈 · 성실(誠實)
        </span>
      </div>

      {/* 교표 — 배너 아래로 살짝 겹쳐 놓아 제목과 이어집니다 */}
      <span className="absolute -bottom-5 left-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFFDF3] p-1.5 shadow-[0_10px_22px_-10px_rgba(10,46,34,0.75)] ring-[3px] ring-white">
        <img src={EMBLEM_SRC} alt="관양중학교 교표" className="h-full w-full object-contain" />
      </span>
    </div>
  )
}

const ROLE_CARDS: {
  key: 'student' | PinRole
  emoji: string
  title: string
  desc: string
  tone: string
}[] = [
  {
    key: 'student',
    emoji: '🎒',
    title: '학생',
    desc: '내 학년·반 시간표와 수행평가',
    tone: 'from-mint-100 to-forest-50 ring-forest-200',
  },
  {
    key: 'council',
    emoji: '📣',
    title: '학생회',
    desc: '공지·건의·분실물 관리',
    tone: 'from-ginkgo-50 to-white ring-ginkgo-200',
  },
  {
    key: 'teacher',
    emoji: '👩‍🏫',
    title: '선생님',
    desc: '전 학년 수행평가 관리',
    tone: 'from-forest-50 to-white ring-forest-200',
  },
  {
    key: 'admin',
    emoji: '🛡️',
    title: '관리자',
    desc: '학생회 임원 지정·전체 관리',
    tone: 'from-violet-50 to-white ring-violet-200',
  },
]

/* ----------------------------- 학생 입력 ----------------------------- */

function StudentForm({
  initial,
  timetable,
  submitLabel,
  onSubmit,
  onBack,
}: {
  initial: StudentProfile | null
  timetable: TimetableData | null
  submitLabel: string
  onSubmit: (profile: StudentProfile) => void
  onBack: () => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [grade, setGrade] = useState<Grade>(initial?.grade ?? 1)
  const [classNo, setClassNo] = useState<number>(initial?.classNo ?? 1)
  const [error, setError] = useState('')

  const numbers = classNumbersOf(timetable, grade)

  useEffect(() => {
    if (!numbers.includes(classNo)) setClassNo(numbers[0] ?? 1)
  }, [numbers, classNo])

  const submit = () => {
    if (!name.trim()) {
      setError('이름을 입력해 주세요.')
      return
    }
    onSubmit({ name: name.trim(), grade, classNo })
  }

  return (
    <div className="space-y-3.5">
      <Field label="이름" required hint="예) 김관양 — 같은 이름으로 학생회 임원 지정 여부를 확인해요.">
        <TextInput
          value={name}
          autoFocus
          placeholder="이름을 입력해 주세요"
          onChange={(event) => {
            setName(event.target.value)
            setError('')
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') submit()
          }}
        />
      </Field>

      <div>
        <span className="mb-1.5 block text-[12px] font-semibold text-slate-600">
          학년 <span className="text-rose-500">*</span>
        </span>
        <div className="flex gap-1.5">
          {GRADES.map((value) => (
            <Chip key={value} active={grade === value} onClick={() => setGrade(value)}>
              {value}학년
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <span className="mb-1.5 block text-[12px] font-semibold text-slate-600">
          반 <span className="text-rose-500">*</span>
        </span>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
          {numbers.map((value) => (
            <Chip key={value} active={classNo === value} onClick={() => setClassNo(value)}>
              {value}반
            </Chip>
          ))}
        </div>
        <p className="mt-1 text-[11px] text-slate-400">
          {timetable ? 'NEIS 시간표의 실제 학급 수를 불러왔어요.' : '학급 정보를 불러오는 중…'}
        </p>
      </div>

      <div className="flex items-center gap-2.5 rounded-2xl bg-forest-50 px-3.5 py-3">
        <span className="text-xl">🎒</span>
        <div className="min-w-0">
          <p className="text-[13px] font-bold text-forest-900">
            {name.trim() || '이름'} · {grade}학년 {classNo}반
          </p>
          <p className="text-[11px] text-forest-600/80">
            이 학년·반 전용 시간표와 수행평가만 보여 드려요.
          </p>
        </div>
      </div>

      {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

      <div className="flex justify-between gap-2 pt-1">
        <Button variant="ghost" size="sm" onClick={onBack}>
          ← 역할 다시 선택
        </Button>
        <Button size="sm" onClick={submit} disabled={!name.trim()}>
          {submitLabel}
        </Button>
      </div>
    </div>
  )
}

/* --------------------------- 역할 로그인 ---------------------------- */

export function LoginModal() {
  const {
    loginOpen,
    closeLogin,
    role,
    student,
    isAdmin,
    loginWithPin,
    loginStudent,
    updateStudent,
    logout,
    teacherPin,
    councilPin,
    adminPin,
  } = useAuth()
  const { toast } = useToast()

  const [step, setStep] = useState<Step>('roles')
  const [pinRole, setPinRole] = useState<PinRole>('council')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [timetable, setTimetable] = useState<TimetableData | null>(null)
  const [membersOpen, setMembersOpen] = useState(false)

  useEffect(() => {
    if (!loginOpen || timetable) return
    let alive = true
    void loadTimetable().then((data) => {
      if (alive) setTimetable(data)
    })
    return () => {
      alive = false
    }
  }, [loginOpen, timetable])

  useEffect(() => {
    if (loginOpen) {
      setStep('roles')
      setPin('')
      setError('')
    }
  }, [loginOpen])

  const pinMeta: Record<PinRole, { emoji: string; title: string; desc: string; demo: string }> = {
    council: {
      emoji: '📣',
      title: '학생회 로그인',
      desc: '학생회 소식과 분실물·건의함 관리 권한이 생겨요.',
      demo: councilPin,
    },
    teacher: {
      emoji: '👩‍🏫',
      title: '선생님 로그인',
      desc: '전 학년 수행평가와 모든 게시판을 관리할 수 있어요.',
      demo: teacherPin,
    },
    admin: {
      emoji: '🛡️',
      title: '관리자 로그인',
      desc: '선생님 권한에 더해 학생회 임원을 지정·관리할 수 있어요.',
      demo: adminPin,
    },
  }

  const accountName = student ? `${student.name} · ${student.grade}학년 ${student.classNo}반` : roleLabel(role)

  /* 로그인된 상태 — 내 프로필 / 로그아웃 / 관리자 메뉴 */
  if (role) {
    return (
      <>
        <Modal
          open={loginOpen}
          onClose={closeLogin}
          title="내 프로필"
          description="이 기기에 로그인 상태가 저장돼요."
          hero={<LoginBanner />}
          footer={
            <Button variant="ghost" size="sm" onClick={closeLogin}>
              닫기
            </Button>
          }
        >
          {step === 'edit' && student ? (
            <StudentForm
              initial={student}
              timetable={timetable}
              submitLabel="저장"
              onSubmit={(next) => {
                updateStudent(next)
                setStep('roles')
                toast(`${next.grade}학년 ${next.classNo}반으로 바꿨어요.`)
              }}
              onBack={() => setStep('roles')}
            />
          ) : (
            <div className="space-y-3.5">
              <div className="flex items-center gap-3 rounded-2xl bg-forest-50 px-4 py-3.5">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-2xl ring-1 ring-forest-100">
                  {roleEmoji(role)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p className="truncate text-[15px] font-bold text-forest-900">{accountName}</p>
                    <Badge tone="brand">{roleLabel(role)}</Badge>
                    {role === 'council' && student && <Badge tone="gold">학생회 임원</Badge>}
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-forest-700/80">
                    {role === 'admin'
                      ? '수행평가 · 학생회 · 분실물 · 건의함 · 임원 관리'
                      : role === 'teacher'
                        ? '전 학년 수행평가 · 학생회 · 분실물 · 건의함'
                        : role === 'council'
                          ? student
                            ? '우리 반 전용 화면 + 학생회 관리 권한'
                            : '학생회 소식 · 분실물 · 건의함 관리'
                          : '우리 학년·반 전용 시간표와 수행평가'}
                  </p>
                </div>
              </div>

              {student && (
                <button
                  onClick={() => setStep('edit')}
                  className="flex w-full items-center justify-between rounded-2xl border border-slate-200 px-4 py-3 text-left transition hover:border-forest-300 hover:bg-forest-50/50"
                >
                  <span>
                    <span className="block text-[13px] font-bold text-forest-900">학년·반 수정</span>
                    <span className="mt-0.5 block text-[11px] text-slate-500">
                      전학·반 변경 시 여기서 바꿔 주세요.
                    </span>
                  </span>
                  <span className="text-slate-400">›</span>
                </button>
              )}

              {isAdmin && (
                <button
                  onClick={() => setMembersOpen(true)}
                  className="flex w-full items-center justify-between rounded-2xl border border-violet-200 bg-violet-50/60 px-4 py-3 text-left transition hover:border-violet-300 hover:bg-violet-50"
                >
                  <span>
                    <span className="block text-[13px] font-bold text-violet-900">🛡️ 학생회 임원 관리</span>
                    <span className="mt-0.5 block text-[11px] text-violet-700/80">
                      학생을 임원으로 지정하면 그 이름으로 로그인할 때 자동 적용돼요.
                    </span>
                  </span>
                  <span className="text-violet-400">›</span>
                </button>
              )}

              {dataMode === 'demo' && (
                <div className="rounded-2xl border border-dashed border-slate-200 px-3.5 py-3">
                  <p className="text-[11.5px] font-semibold text-slate-600">데모 데이터</p>
                  <p className="mt-1 text-[10.5px] leading-relaxed text-slate-500">
                    이 기기 브라우저에 저장된 예시 데이터를 처음 상태로 되돌립니다.
                  </p>
                  <Button
                    variant="white"
                    size="sm"
                    className="mt-2"
                    onClick={() => {
                      if (!window.confirm('데모 데이터를 처음 예시 상태로 되돌릴까요?')) return
                      resetDemoData()
                      toast('데모 데이터를 초기화했습니다. 새로고침합니다.', 'info')
                      window.setTimeout(() => window.location.reload(), 500)
                    }}
                  >
                    데모 데이터 초기화
                  </Button>
                </div>
              )}

              <div className="flex justify-end border-t border-slate-100 pt-3">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    logout()
                    setStep('roles')
                    setPin('')
                    setError('')
                    toast('로그아웃했습니다.', 'info')
                  }}
                >
                  로그아웃
                </Button>
              </div>
            </div>
          )}
        </Modal>
        <CouncilMembersModal open={membersOpen} onClose={() => setMembersOpen(false)} />
      </>
    )
  }

  /* 로그인 전 — 역할 선택 → 학생 정보 / PIN */
  return (
    <Modal
      open={loginOpen}
      onClose={closeLogin}
      hero={<LoginBanner />}
      title={
        step === 'student' || step === 'edit'
          ? '🎒 학생으로 시작하기'
          : step === 'pin'
            ? `${pinMeta[pinRole].emoji} ${pinMeta[pinRole].title}`
            : '관양중 도우미 시작하기'
      }
      description={
        step === 'roles'
          ? '역할을 고르면 맞춤 화면으로 바로 시작해요. 둘러보기만 해도 괜찮아요.'
          : step === 'pin'
            ? pinMeta[pinRole].desc
            : undefined
      }
    >
      {step === 'roles' && (
        <div className="space-y-3.5">
          <div className="grid min-w-0 grid-cols-2 gap-2">
            {ROLE_CARDS.map((card) => (
              <button
                key={card.key}
                onClick={() => {
                  setError('')
                  if (card.key === 'student') {
                    setStep('student')
                  } else {
                    setPinRole(card.key)
                    setPin('')
                    setStep('pin')
                  }
                }}
                className={classNames(
                  'min-w-0 rounded-2xl bg-gradient-to-br p-3.5 text-left ring-1 transition hover:-translate-y-0.5 hover:shadow-card',
                  card.tone,
                )}
              >
                <span className="text-2xl">{card.emoji}</span>
                <p className="mt-1.5 break-words text-[14px] font-bold text-forest-900">{card.title}</p>
                <p className="mt-0.5 break-words text-[10.5px] leading-snug text-slate-500">{card.desc}</p>
              </button>
            ))}
          </div>

          {dataMode === 'demo' && (
            <div className="rounded-2xl border border-dashed border-slate-200 px-3.5 py-3 text-[11px] leading-relaxed text-slate-500">
              <p className="font-semibold text-slate-600">데모 PIN 안내</p>
              <p className="mt-0.5 break-words">
                선생님 <b className="text-forest-700">{teacherPin}</b> · 학생회{' '}
                <b className="text-forest-700">{councilPin}</b> · 관리자{' '}
                <b className="text-forest-700">{adminPin}</b>
              </p>
            </div>
          )}

          <button
            onClick={closeLogin}
            className="w-full rounded-xl py-2 text-[12px] font-semibold text-slate-500 transition hover:bg-slate-50 hover:text-forest-700"
          >
            로그인 없이 둘러보기 →
          </button>
        </div>
      )}

      {step === 'student' && (
        <StudentForm
          initial={student}
          timetable={timetable}
          submitLabel="시작하기"
          onSubmit={(profile) => {
            const next = loginStudent(profile.name, profile.grade, profile.classNo)
            closeLogin()
            toast(
              `${profile.name} · ${profile.grade}학년 ${profile.classNo}반 ${
                next === 'council' ? '학생회 임원' : '학생'
              }으로 시작합니다.`,
            )
          }}
          onBack={() => setStep('roles')}
        />
      )}

      {step === 'pin' && (
        <div className="space-y-3.5">
          <Field label={`${roleLabel(pinRole)} PIN`} required>
            <TextInput
              type="password"
              inputMode="numeric"
              value={pin}
              autoFocus
              placeholder="PIN 4자리"
              onChange={(event) => {
                setPin(event.target.value)
                setError('')
              }}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return
                const next = loginWithPin(pin)
                if (next) {
                  closeLogin()
                  toast(`${roleLabel(next)} 모드로 시작합니다.`)
                } else {
                  setError('PIN이 맞지 않습니다.')
                }
              }}
            />
          </Field>

          {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

          {dataMode === 'demo' ? (
            <p className="rounded-2xl bg-forest-50 px-3.5 py-3 text-[11px] leading-relaxed text-forest-700">
              데모 {roleLabel(pinRole)} PIN — <b>{pinMeta[pinRole].demo}</b>
              <br />
              실제 운영 시 <code className="break-all rounded bg-white px-1">VITE_ADMIN_PIN</code>·
              <code className="ml-1 break-all rounded bg-white px-1">VITE_TEACHER_PIN</code>·
              <code className="ml-1 break-all rounded bg-white px-1">VITE_COUNCIL_PIN</code> 환경변수로 바꿔 주세요.
            </p>
          ) : (
            <p className="rounded-2xl bg-forest-50 px-3.5 py-3 text-[11px] leading-relaxed text-forest-700">
              학교에서 안내받은 PIN을 입력해 주세요. 분실했다면 관리자에게 문의하세요.
            </p>
          )}

          {pinRole === 'council' && (
            <p className="rounded-2xl bg-slate-50 px-3.5 py-3 text-[11px] leading-relaxed text-slate-500">
              학생회 임원으로 지정된 학생은 PIN 없이 <b>이름으로 로그인</b>하면 학생회 권한이 자동으로
              켜져요.
            </p>
          )}

          <div className="flex justify-between gap-2">
            <Button variant="ghost" size="sm" onClick={() => setStep('roles')}>
              ← 역할 다시 선택
            </Button>
            <Button
              size="sm"
              disabled={!pin.trim()}
              onClick={() => {
                const next = loginWithPin(pin)
                if (next) {
                  closeLogin()
                  toast(`${roleLabel(next)} 모드로 시작합니다.`)
                } else {
                  setError('PIN이 맞지 않습니다.')
                }
              }}
            >
              인증하고 시작
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

/* ------------------------- 학생회 임원 관리 -------------------------- */

export function CouncilMembersModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { councilMembers, knownStudents, toggleCouncilMember, isCouncilName } = useAuth()
  const { toast } = useToast()

  const candidates = useMemo(() => {
    const rows: { profile: StudentProfile; demo: boolean }[] = DEMO_STUDENTS.map((profile) => ({
      profile,
      demo: true,
    }))
    const push = (profile: StudentProfile, demo: boolean) => {
      if (rows.some((row) => row.profile.name.trim() === profile.name.trim())) return
      rows.push({ profile, demo })
    }
    knownStudents.forEach((profile) => push(profile, false))
    councilMembers.forEach((member) => push(member, member.source === 'demo'))
    return rows
  }, [knownStudents, councilMembers])

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="🛡️ 학생회 임원 지정·관리"
      description="토글 한 번으로 임원을 지정하거나 해제할 수 있어요."
      footer={
        <Button size="sm" onClick={onClose}>
          확인
        </Button>
      }
    >
      <div className="space-y-2.5">
        <p className="rounded-2xl bg-violet-50 px-3.5 py-3 text-[11px] leading-relaxed text-violet-800">
          지정된 학생이 <b>자기 이름으로 로그인</b>하면 학생회 권한이 자동으로 켜집니다. (예: 김관양 ·
          2학년 3반)
        </p>

        {candidates.map(({ profile, demo }) => {
          const designated = isCouncilName(profile.name)
          return (
            <div
              key={`${profile.name}-${profile.grade}-${profile.classNo}`}
              className={classNames(
                'flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5',
                designated ? 'border-violet-200 bg-violet-50/60' : 'border-slate-200 bg-white',
              )}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-lg ring-1 ring-slate-100">
                {designated ? '📣' : '🎒'}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-bold text-forest-900">
                  {profile.name} <span className="font-medium text-slate-400">·</span>{' '}
                  {profile.grade}학년 {profile.classNo}반
                </p>
                <p className="text-[10.5px] text-slate-400">{demo ? '데모 학생' : '로그인한 학생'}</p>
              </div>
              {designated && <Badge tone="purple">임원</Badge>}
              <Button
                variant={designated ? 'danger' : 'soft'}
                size="sm"
                onClick={() => {
                  toggleCouncilMember(profile)
                  toast(
                    designated
                      ? `${profile.name} 학생의 학생회 임원을 해제했습니다.`
                      : `${profile.name} 학생을 학생회 임원으로 지정했습니다.`,
                    designated ? 'info' : 'success',
                  )
                }}
              >
                {designated ? '해제' : '지정'}
              </Button>
            </div>
          )
        })}

        <p className="pt-1 text-center text-[10.5px] text-slate-400">
          현재 임원 {councilMembers.length}명 · 이 기기 브라우저에 저장됩니다.
        </p>
      </div>
    </Modal>
  )
}
