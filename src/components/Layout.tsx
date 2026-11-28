import { useState, type ReactNode } from 'react'
import { roleLabel, useAuth } from '../lib/auth'
import { dataMode, resetDemoData } from '../lib/db'
import { classNames } from '../lib/utils'
import {
  IconBox,
  IconCheck,
  IconClipboard,
  IconHome,
  IconInfo,
  IconMail,
  IconMeal,
  IconMegaphone,
  IconShield,
} from './icons'
import { Badge, Button, Field, Modal, TextInput } from './ui'
import { useToast } from './Toast'

export type TabKey = 'assessments' | 'council' | 'meals' | 'lost-found' | 'suggestions'

/** 교표 이미지 — GitHub Pages 하위 경로에서도 찾을 수 있도록 배포 경로 기준으로 불러옵니다. */
const EMBLEM_SRC = `${import.meta.env.BASE_URL}icons/kwanyang-emblem.png`

export const TABS: { key: TabKey; label: string; icon: typeof IconClipboard }[] = [
  { key: 'assessments', label: '수행평가', icon: IconClipboard },
  { key: 'council', label: '학생회', icon: IconMegaphone },
  { key: 'meals', label: '급식·투표', icon: IconMeal },
  { key: 'lost-found', label: '분실물', icon: IconBox },
  { key: 'suggestions', label: '건의함', icon: IconMail },
]

function AdminLoginModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { role, login, logout, teacherPin, councilPin } = useAuth()
  const { toast } = useToast()
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')

  const submit = () => {
    const next = login(pin)
    if (next) {
      setPin('')
      setError('')
      toast(`${roleLabel(next)} 모드로 전환했습니다.`)
      onClose()
    } else {
      setError('비밀번호가 맞지 않습니다.')
    }
  }

  if (role) {
    return (
      <Modal
        open={open}
        onClose={onClose}
        title={`${roleLabel(role)} 모드 사용 중`}
        description="글 작성·수정·삭제와 답변 기능을 사용할 수 있습니다."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={onClose}>
              닫기
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                logout()
                toast('관리자 모드를 종료했습니다.', 'info')
                onClose()
              }}
            >
              로그아웃
            </Button>
          </>
        }
      >
        <div className="space-y-3 text-sm text-slate-600">
          <div className="flex items-center gap-3 rounded-2xl bg-mint-100 px-4 py-3.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-forest-500">
              <IconShield />
            </span>
            <div>
              <p className="font-bold text-forest-900">{roleLabel(role)} 권한</p>
              <p className="text-xs text-slate-500">
                {role === 'teacher'
                  ? '수행평가 관리 · 학생회 · 급식 투표 · 분실물 · 건의함 답변'
                  : '학생회 소식 · 급식 투표 · 분실물 · 건의함 답변'}
              </p>
            </div>
          </div>
          {dataMode === 'demo' && (
            <div className="rounded-2xl border border-dashed border-slate-200 p-3.5">
              <p className="text-xs font-semibold text-slate-600">데모 데이터</p>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                지금 화면은 브라우저 저장소(localStorage)에 저장됩니다. 예시 데이터를 처음 상태로
                되돌리려면 아래 버튼을 눌러 주세요.
              </p>
              <Button
                variant="white"
                size="sm"
                className="mt-2.5"
                onClick={() => {
                  if (window.confirm('데모 데이터를 처음 예시 상태로 되돌릴까요?')) {
                    resetDemoData()
                    toast('데모 데이터를 초기화했습니다. 새로고침합니다.', 'info')
                    window.setTimeout(() => window.location.reload(), 500)
                  }
                }}
              >
                데모 데이터 초기화
              </Button>
            </div>
          )}
        </div>
      </Modal>
    )
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="관리자(선생님·학생회) 인증"
      description="수행평가 등록과 답변 작성을 위해 비밀번호를 입력해 주세요."
      footer={
        <>
          <Button variant="ghost" size="sm" onClick={onClose}>
            취소
          </Button>
          <Button size="sm" onClick={submit} disabled={!pin.trim()}>
            인증하기
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field label="관리자 비밀번호" required>
          <TextInput
            type="password"
            inputMode="numeric"
            value={pin}
            autoFocus
            placeholder="비밀번호 입력"
            onChange={(event) => {
              setPin(event.target.value)
              setError('')
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') submit()
            }}
          />
        </Field>
        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
        <div className="flex items-start gap-2 rounded-2xl bg-forest-50 px-3.5 py-3 text-[11px] leading-relaxed text-forest-700">
          <IconInfo width={16} height={16} className="mt-0.5 shrink-0" />
          {dataMode === 'demo' ? (
            <p>
              데모 기본 비밀번호 — 선생님 <b>{teacherPin}</b> · 학생회 <b>{councilPin}</b>
              <br />
              실제 운영 시 <code className="rounded bg-white px-1">VITE_TEACHER_PIN</code>,
              <code className="ml-1 rounded bg-white px-1">VITE_COUNCIL_PIN</code> 환경변수로 바꿔 주세요.
            </p>
          ) : (
            <p>비밀번호는 학교에서 안내받은 값을 입력해 주세요. 분실했다면 관리자에게 문의하세요.</p>
          )}
        </div>
      </div>
    </Modal>
  )
}

function AdminTrigger({ onClick, className }: { onClick: () => void; className?: string }) {  const { role } = useAuth()
  return (
    <button
      onClick={onClick}
      className={classNames(
        'inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[12px] font-semibold transition',
        role
          ? 'bg-mint-200 text-forest-700 hover:bg-forest-100'
          : 'bg-white text-forest-700 ring-1 ring-forest-100 hover:bg-forest-50',
        className,
      )}
    >
      <IconShield width={16} height={16} />
      {role ? roleLabel(role) : '선생님 모드'}
    </button>
  )
}

/* ------------------------- 홈 화면 앱 설치 안내 ------------------------- */

function usesStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false
  const nav = navigator as Navigator & { standalone?: boolean }
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true
}

function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  )
}

function InstallGuideModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const standalone = usesStandaloneMode()
  const ios = isIOSDevice()

  const guides = [
    {
      key: 'ios',
      title: '아이폰 · 아이패드',
      badge: 'Safari',
      steps: ['아래쪽 공유 버튼(□↑)을 누릅니다.', '목록에서 「홈 화면에 추가」를 고릅니다.', '오른쪽 위 「추가」를 누르면 끝!'],
    },
    {
      key: 'android',
      title: '안드로이드',
      badge: 'Chrome',
      steps: ['오른쪽 위 ⋮ 메뉴를 누릅니다.', '「앱 설치」 또는 「홈 화면에 추가」를 고릅니다.', '「설치」를 누르면 끝!'],
    },
  ]

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="📱 앱으로 설치하기"
      description="홈 화면에 추가하면 주소창 없이 앱처럼 열려요."
      footer={
        <Button size="sm" onClick={onClose}>
          확인
        </Button>
      }
    >
      <div className="space-y-3">
        {standalone ? (
          <div className="flex items-center gap-2 rounded-2xl bg-mint-100 px-3.5 py-3 text-[12px] font-semibold text-forest-800">
            <IconCheck width={16} height={16} />
            지금 이미 앱으로 열려 있어요. 홈 화면 아이콘으로 잘 설치되었습니다.
          </div>
        ) : (
          <div className="rounded-2xl bg-forest-50 px-3.5 py-3 text-[11.5px] leading-relaxed text-forest-700">
            홈 화면에 추가하면 <b>알림</b>과 <b>오프라인 실행</b>이 더 잘 동작해요.
          </div>
        )}

        {guides.map((guide) => {
          const highlighted = (guide.key === 'ios' && ios) || (guide.key === 'android' && !ios)
          return (
            <div
              key={guide.key}
              className={classNames(
                'rounded-2xl border p-3.5',
                highlighted ? 'border-forest-300 bg-white ring-1 ring-forest-100' : 'border-slate-200 bg-white',
              )}
            >
              <div className="flex items-center gap-2">
                <p className="text-[13px] font-bold text-forest-900">{guide.title}</p>
                <Badge tone={highlighted ? 'green' : 'gray'}>{guide.badge}</Badge>
                {highlighted && <span className="text-[10.5px] font-semibold text-forest-500">이 기기</span>}
              </div>
              <ol className="mt-2 space-y-1.5">
                {guide.steps.map((step, index) => (
                  <li key={step} className="flex items-start gap-2 text-[12px] leading-relaxed text-slate-600">
                    <span
                      className={classNames(
                        'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold',
                        highlighted ? 'bg-forest-700 text-white' : 'bg-slate-100 text-slate-500',
                      )}
                    >
                      {index + 1}
                    </span>
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          )
        })}

        <div className="flex items-start gap-2 rounded-2xl bg-slate-50 px-3.5 py-3 text-[11px] leading-relaxed text-slate-500">
          <IconInfo width={15} height={15} className="mt-0.5 shrink-0" />
          <p>
            PC에서는 크롬·엣지 주소창 오른쪽의 <b>설치 아이콘</b>을 누르면 됩니다. 앱으로 설치해도
            로그인 없이 같은 데이터를 보여 줘요.
          </p>
        </div>
      </div>
    </Modal>
  )
}

export function Layout({
  tab,
  onNavigate,
  children,
}: {
  tab: TabKey
  onNavigate: (key: TabKey) => void
  children: ReactNode
}) {
  const [adminOpen, setAdminOpen] = useState(false)
  const [installOpen, setInstallOpen] = useState(false)
  const { role } = useAuth()

  return (
    <div className="min-h-dvh">
      {/* ---------- 데스크톱 사이드바 ---------- */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[268px] flex-col bg-forest-700 text-white lg:flex">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-forest-500/50 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-ginkgo-500 via-ginkgo-300 to-transparent" />
        <div className="relative px-6 pb-5 pt-7">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFFDF3] p-1.5 shadow-lg shadow-black/25 ring-1 ring-ginkgo-300/50">
              <img
                src={EMBLEM_SRC}
                alt="관양중학교 교표"
                className="h-full w-full object-contain"
              />
            </span>
            <div className="min-w-0">
              <p className="whitespace-nowrap text-[9.5px] font-semibold tracking-[0.08em] text-ginkgo-200">
                GWANYANG MIDDLE SCHOOL
              </p>
              <p className="text-[15px] font-bold leading-tight">관양중학교</p>
            </div>
          </div>
          <h1 className="mt-5 text-lg font-bold leading-snug">
            스마트 학교생활 도우미
          </h1>
          <p className="mt-1 text-[12px] text-mint-200/85">
            수행평가 · 학생회 · 급식 · 분실물 · 건의함
          </p>
        </div>

        <nav className="relative flex-1 space-y-1 px-3">
          {TABS.map((item) => {
            const Icon = item.icon
            const active = tab === item.key
            return (
              <button
                key={item.key}
                onClick={() => onNavigate(item.key)}
                className={classNames(
                  'flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition',
                  active
                    ? 'bg-white/12 text-white shadow-inner ring-1 ring-white/10'
                    : 'text-mint-100/80 hover:bg-white/10 hover:text-white',
                )}
              >
                <Icon width={19} height={19} className={active ? 'text-ginkgo-300' : ''} />
                {item.label}
                {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-ginkgo-400" />}
              </button>
            )
          })}
        </nav>

        <div className="relative space-y-3 px-4 pb-6 pt-4">
          <div className="rounded-2xl bg-white/5 p-3.5 ring-1 ring-white/10">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-mint-100/85">데이터 저장</span>
              <Badge tone={dataMode === 'supabase' ? 'green' : 'gold'}>
                {dataMode === 'supabase' ? 'Supabase 연결' : '데모 모드'}
              </Badge>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-mint-200/70">
              {dataMode === 'supabase'
                ? '실제 데이터가 Supabase에 저장됩니다.'
                : '이 기기 브라우저에 저장됩니다. .env에 Supabase를 연결하면 실제 DB로 전환됩니다.'}
            </p>
          </div>
          <button
            onClick={() => setInstallOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-[12px] font-semibold text-white transition hover:bg-white/15"
          >
            <IconHome width={16} height={16} />
            📱 앱으로 설치하기
          </button>
          <button
            onClick={() => setAdminOpen(true)}
            className={classNames(
              'flex w-full items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-[12px] font-semibold transition',
              role ? 'bg-forest-500 text-white hover:bg-forest-400' : 'bg-white/10 text-white hover:bg-white/15',
            )}
          >
            <IconShield width={16} height={16} />
            {role ? `${roleLabel(role)} 모드` : '선생님 · 학생회 로그인'}
          </button>
        </div>
      </aside>

      {/* ---------- 모바일 상단 헤더 ---------- */}
      <header className="sticky top-0 z-40 border-b border-forest-100/60 bg-white/85 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-2.5 px-4">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFFDF3] p-1 shadow-sm ring-1 ring-forest-200/80">
            <img src={EMBLEM_SRC} alt="관양중학교 교표" className="h-full w-full object-contain" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-bold leading-tight text-forest-900">관양중 도우미</p>
            <p className="truncate text-[10px] text-forest-600/80">
              관양중학교 · 수행평가 · 급식 · 분실물
            </p>
          </div>
          <button
            onClick={() => setInstallOpen(true)}
            aria-label="앱으로 설치하기"
            className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-forest-50 px-2.5 text-[11px] font-semibold text-forest-700 ring-1 ring-forest-100"
          >
            <IconHome width={14} height={14} />
            앱 설치
          </button>
          <AdminTrigger onClick={() => setAdminOpen(true)} />
        </div>
      </header>

      {/* ---------- 본문 ---------- */}
      <div className="lg:pl-[268px]">
        <div className="mx-auto w-full max-w-3xl px-4 pb-[calc(84px+env(safe-area-inset-bottom))] pt-4 sm:px-6 lg:pb-16 lg:pt-9">
          {children}
        </div>
      </div>

      {/* ---------- 모바일 하단 탭 ---------- */}
      <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/80 bg-white/95 shadow-tab backdrop-blur-md lg:hidden">
        <div className="safe-bottom mx-auto grid max-w-3xl grid-cols-5">
          {TABS.map((item) => {
            const Icon = item.icon
            const active = tab === item.key
            return (
              <button
                key={item.key}
                onClick={() => onNavigate(item.key)}
                className="flex min-w-0 flex-col items-center gap-1 px-0.5 pb-2 pt-2.5"
                aria-current={active ? 'page' : undefined}
              >
                <span
                  className={classNames(
                    'flex h-8 w-full max-w-14 items-center justify-center rounded-full transition-colors',
                    active ? 'bg-mint-100 text-forest-800' : 'text-slate-400',
                  )}
                >
                  <Icon width={19} height={19} strokeWidth={active ? 2.1 : 1.8} />
                </span>
                <span
                  className={classNames(
                    'whitespace-nowrap text-[10px] font-semibold tracking-[-0.02em]',
                    active ? 'text-forest-800' : 'text-slate-400',
                  )}
                >
                  {item.label}
                </span>
              </button>
            )
          })}
        </div>
      </nav>

      <AdminLoginModal open={adminOpen} onClose={() => setAdminOpen(false)} />
      <InstallGuideModal open={installOpen} onClose={() => setInstallOpen(false)} />
    </div>
  )
}
