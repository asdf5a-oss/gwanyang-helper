import { useState, type ReactNode } from 'react'
import { roleEmoji, roleLabel, useAuth } from '../lib/auth'
import { dataMode } from '../lib/db'
import { classNames } from '../lib/utils'
import {
  IconCheck,
  IconClipboard,
  IconHome,
  IconInfo,
  IconMail,
  IconMeal,
  IconMegaphone,
  IconBox,
} from './icons'
import { LoginModal } from './LoginModal'
import { ToneProvider, type Tone } from './tone'
import { Badge, Button, Modal } from './ui'

export type TabKey = 'assessments' | 'council' | 'meals' | 'lost-found' | 'suggestions'

/** 교표 이미지 — GitHub Pages 하위 경로에서도 찾을 수 있도록 배포 경로 기준으로 불러옵니다. */
const EMBLEM_SRC = `${import.meta.env.BASE_URL}icons/kwanyang-emblem.png`

/** 사이드바 상단 배경 — 관양중 캠퍼스 일러스트 */
const CAMPUS_ILLUSTRATION = `${import.meta.env.BASE_URL}images/campus-illustration.jpg`

/** 탭별 은은한 강조색 — 상단 히어로 테마와 호응하도록 활성 탭 표시에만 씁니다. */
const TAB_TINTS: Record<TabKey, { pill: string; label: string; icon: string; dot: string }> = {
  assessments: {
    pill: 'bg-[#EDF0FF] text-[#2B3270]',
    label: 'text-[#2B3270]',
    icon: 'text-[#A5B4F7]',
    dot: 'bg-[#93A6F2]',
  },
  council: {
    pill: 'bg-[#FDEDE2] text-[#8A3B22]',
    label: 'text-[#8A3B22]',
    icon: 'text-[#F2B48E]',
    dot: 'bg-[#E9966B]',
  },
  meals: {
    pill: 'bg-mint-100 text-forest-800',
    label: 'text-forest-800',
    icon: 'text-ginkgo-300',
    dot: 'bg-ginkgo-400',
  },
  'lost-found': {
    pill: 'bg-[#E1F6F3] text-[#0A4A52]',
    label: 'text-[#0A4A52]',
    icon: 'text-[#8CE0D5]',
    dot: 'bg-[#6FD3C6]',
  },
  suggestions: {
    pill: 'bg-[#F4EAFB] text-[#5A2A6B]',
    label: 'text-[#5A2A6B]',
    icon: 'text-[#D3B2EC]',
    dot: 'bg-[#C398E0]',
  },
}

export const TABS: { key: TabKey; label: string; icon: typeof IconClipboard }[] = [
  { key: 'assessments', label: '수행평가', icon: IconClipboard },
  { key: 'council', label: '학생회', icon: IconMegaphone },
  { key: 'meals', label: '급식·투표', icon: IconMeal },
  { key: 'lost-found', label: '분실물', icon: IconBox },
  { key: 'suggestions', label: '건의함', icon: IconMail },
]

/* --------------------------- 프로필 · 로그인 --------------------------- */

function ProfileTrigger({ onClick, compact }: { onClick: () => void; compact?: boolean }) {
  const { role, student } = useAuth()
  const label = student
    ? compact
      ? student.name
      : `${student.name} · ${student.grade}학년 ${student.classNo}반`
    : role
      ? roleLabel(role)
      : '로그인'

  return (
    <button
      onClick={onClick}
      className={classNames(
        'inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-2 text-[12px] font-semibold transition sm:px-3',
        role
          ? 'bg-mint-200 text-forest-700 hover:bg-forest-100'
          : 'bg-white text-forest-700 ring-1 ring-forest-100 hover:bg-forest-50',
      )}
    >
      <span className="text-[13px] leading-none">{roleEmoji(role)}</span>
      <span className="max-w-[64px] truncate min-[380px]:max-w-[92px]">{label}</span>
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
  tone,
  onNavigate,
  children,
}: {
  tab: TabKey
  /** 본문에 적용할 탭 테마 톤 — 상단바·사이드바 같은 앱 틀은 포레스트 그린을 유지합니다. */
  tone: Tone
  onNavigate: (key: TabKey) => void
  children: ReactNode
}) {
  const [installOpen, setInstallOpen] = useState(false)
  const { role, student, openLogin } = useAuth()

  return (
    <div className="min-h-dvh">
      {/* ---------- 데스크톱 사이드바 ---------- */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[268px] flex-col bg-forest-700 text-white lg:flex">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-56 bg-gradient-to-b from-forest-500/50 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-ginkgo-500 via-ginkgo-300 to-transparent" />
        <div className="relative px-6 pb-5 pt-7">
          <img
            src={CAMPUS_ILLUSTRATION}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-36 w-full object-cover object-[72%_62%] opacity-30"
          />
          <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-forest-700/25 via-forest-700/70 to-forest-700" />
          <div className="relative flex items-center gap-3">
            <span className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-2xl bg-[#FFFDF3] p-1.5 shadow-lg shadow-black/30 ring-2 ring-ginkgo-300/45">
              <img
                src={EMBLEM_SRC}
                alt="관양중학교 교표"
                className="h-full w-full object-contain"
              />
            </span>
            <div className="min-w-0">
              <p className="whitespace-nowrap text-[9px] font-semibold tracking-[0.14em] text-ginkgo-200/95">
                GWANYANG MIDDLE SCHOOL
              </p>
              <p className="mt-0.5 text-[16px] font-bold leading-tight tracking-[-0.01em]">
                관양중학교
              </p>
            </div>
          </div>
          <div className="relative mt-4 h-px bg-gradient-to-r from-ginkgo-300/45 via-white/15 to-transparent" />
          <p className="relative mt-3 text-[9.5px] font-semibold tracking-[0.16em] text-ginkgo-200/80">
            SCHOOL LIFE ASSISTANT
          </p>
          <h1 className="relative mt-1 text-[17px] font-bold leading-snug">
            스마트 학교생활 도우미
          </h1>
          <p className="relative mt-1 text-[12px] text-mint-200/85">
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
                <Icon width={19} height={19} className={active ? TAB_TINTS[item.key].icon : ''} />
                {item.label}
                {active && (
                  <span
                    className={classNames(
                      'ml-auto h-1.5 w-1.5 rounded-full',
                      TAB_TINTS[item.key].dot,
                    )}
                  />
                )}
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
            onClick={openLogin}
            className={classNames(
              'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[12px] font-semibold transition',
              role ? 'bg-white/15 text-white hover:bg-white/20' : 'bg-white/10 text-white hover:bg-white/15',
            )}
          >
            <span className="text-lg leading-none">{roleEmoji(role)}</span>
            <span className="min-w-0 flex-1">
              {student ? (
                <>
                  <span className="block truncate text-[13px] font-bold">{student.name}</span>
                  <span className="block truncate text-[10.5px] font-medium text-mint-100/80">
                    {student.grade}학년 {student.classNo}반 · {roleLabel(role)}
                  </span>
                </>
              ) : (
                <>
                  <span className="block truncate text-[13px] font-bold">
                    {role ? roleLabel(role) : '역할 로그인'}
                  </span>
                  <span className="block truncate text-[10.5px] font-medium text-mint-100/80">
                    {role ? '내 프로필 · 로그아웃' : '학생 · 학생회 · 선생님 · 관리자'}
                  </span>
                </>
              )}
            </span>
            <span className="text-mint-100/60">›</span>
          </button>

          <button
            onClick={() => setInstallOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-white/10 px-3 py-2.5 text-[12px] font-semibold text-white transition hover:bg-white/15"
          >
            <IconHome width={16} height={16} />
            앱으로 설치하기
          </button>
        </div>
      </aside>

      {/* ---------- 모바일 상단 헤더 ---------- */}
      <header className="safe-top fixed inset-x-0 top-0 z-40 border-b border-forest-100/60 bg-white/85 backdrop-blur-md lg:hidden">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-3.5 sm:gap-2.5 sm:px-6">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFFDF3] p-1 shadow-sm ring-1 ring-forest-200/80">
            <img src={EMBLEM_SRC} alt="관양중학교 교표" className="h-full w-full object-contain" />
          </span>
          <div className="min-w-0 flex-1 overflow-hidden">
            <p className="truncate text-[14px] font-bold leading-tight text-forest-900">
              관양중 스마트 도우미
            </p>
            <p className="truncate text-[10px] text-forest-600/80">
              관양중학교 · 수행평가 · 급식 · 분실물
            </p>
          </div>
          <button
            onClick={() => setInstallOpen(true)}
            aria-label="앱으로 설치하기"
            className="flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-forest-50 px-2.5 text-[11px] font-semibold text-forest-700 ring-1 ring-forest-100"
          >
            <IconHome width={14} height={14} />
            <span className="hidden min-[380px]:inline">앱 설치</span>
          </button>
          <ProfileTrigger onClick={openLogin} compact />
        </div>
      </header>

      {/* ---------- 본문 ---------- */}
      <div className="min-w-0 max-w-full lg:pl-[268px]">
        {/* 이 범위 안에서는 tone-* 클래스가 선택된 탭의 색으로 칠해집니다. */}
        <div data-tone={tone} className="app-main mx-auto w-full max-w-3xl px-4 sm:px-6">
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
                    active ? TAB_TINTS[item.key].pill : 'text-slate-400',
                  )}
                >
                  <Icon width={19} height={19} strokeWidth={active ? 2.1 : 1.8} />
                </span>
                <span
                  className={classNames(
                    'whitespace-nowrap text-[10px] font-semibold tracking-[-0.02em]',
                    active ? TAB_TINTS[item.key].label : 'text-slate-400',
                  )}
                >
                  {item.label}
                </span>
              </button>
            )
          })}
        </div>
      </nav>

      {/* 앱 틀(설치 안내·로그인)은 탭과 무관하게 포레스트 그린 톤으로 고정합니다. */}
      <ToneProvider tone="meals">
        <InstallGuideModal open={installOpen} onClose={() => setInstallOpen(false)} />
        <LoginModal />
      </ToneProvider>
    </div>
  )
}
