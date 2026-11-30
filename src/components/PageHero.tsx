import type { ReactNode } from 'react'
import { classNames } from '../lib/utils'

/** 배포 경로(GitHub Pages 하위 경로)에서도 찾을 수 있게 BASE_URL 기준으로 불러옵니다. */
const heroImage = (file: string) => `${import.meta.env.BASE_URL}images/${file}`
const EMBLEM_SRC = `${import.meta.env.BASE_URL}icons/kwanyang-emblem.png`

export type HeroStat = {
  label: string
  value: ReactNode
  unit?: string
}

/** 5개 카테고리 탭의 히어로 테마 */
export type HeroTheme = 'meals' | 'assessments' | 'council' | 'lostfound' | 'suggestions'

type HeroPalette = {
  /** 배경 일러스트 파일 — 탭마다 다른 메인 이미지 */
  image: string
  /** 일러스트 위치·불투명도 (사물은 오른쪽, 왼쪽은 텍스트 자리) */
  imageClass: string
  /** 카드 틀: 배경·테두리·그림자 */
  section: string
  /** 좌→우 가독성 그라데이션 */
  overlayRight: string
  /** 위→아래 톤 정리 그라데이션 */
  overlayVertical: string
  /** 상단 포인트 라인 */
  topLine: string
  /** eyebrow 점 / 글자 */
  eyebrowDot: string
  eyebrowText: string
  /** 본문 설명 */
  description: string
  /** 유리 질감 통계 카드 */
  statCard: string
  statLabel: string
  statUnit: string
  footnote: string
  /** 은행잎 장식 색 */
  leaf: string
}

/**
 * 탭별 테마 팔레트.
 * 카드 틀(라운드·교표 워터마크·은행잎·유리 카드·그라데이션 블렌드)은 모두 같게 두고
 * 배경색·오버레이·포인트 색만 탭에 맞춰 분리합니다.
 */
const PALETTES: Record<HeroTheme, HeroPalette> = {
  // 오늘·급식 — 기존 포레스트 그린 + 골드
  meals: {
    image: 'campus-illustration.jpg',
    imageClass: 'object-[74%_58%] opacity-60',
    section: 'bg-forest-800 ring-forest-700/40 shadow-[0_18px_44px_-24px_rgba(10,46,34,0.85)]',
    overlayRight: 'from-forest-900/95 via-forest-900/78 to-forest-800/20',
    overlayVertical: 'from-forest-900/80 via-forest-900/10 to-forest-900/25',
    topLine: 'from-ginkgo-400 via-ginkgo-200/70 to-transparent',
    eyebrowDot: 'bg-ginkgo-300',
    eyebrowText: 'text-ginkgo-200/95',
    description: 'text-mint-100/90',
    statCard: 'border-white/15 bg-forest-900/40',
    statLabel: 'text-mint-100/85',
    statUnit: 'text-mint-100/75',
    footnote: 'text-mint-100/85',
    leaf: 'text-ginkgo-200/35',
  },
  // 수행평가·시험 — 딥 인디고/네이비 + 스카이·골드
  assessments: {
    image: 'hero-assessments.jpg',
    imageClass: 'object-[78%_52%] opacity-[0.62]',
    section: 'bg-[#171B45] ring-[#2F3872]/50 shadow-[0_18px_44px_-24px_rgba(9,13,46,0.92)]',
    overlayRight: 'from-[#0A0E2E]/95 via-[#101438]/80 to-[#1B2456]/20',
    overlayVertical: 'from-[#0A0E2E]/80 via-[#0A0E2E]/10 to-[#0A0E2E]/25',
    topLine: 'from-sky-300 via-ginkgo-200/70 to-transparent',
    eyebrowDot: 'bg-sky-300',
    eyebrowText: 'text-sky-200',
    description: 'text-sky-100/90',
    statCard: 'border-white/15 bg-[#0B1034]/45',
    statLabel: 'text-sky-100/85',
    statUnit: 'text-sky-100/75',
    footnote: 'text-sky-100/85',
    leaf: 'text-sky-200/30',
  },
  // 학생회 — 웜 테라코타/버건디 + 피치·골드
  council: {
    image: 'hero-council.jpg',
    imageClass: 'object-[76%_55%] opacity-[0.68]',
    section: 'bg-[#4A211B] ring-[#6D332A]/50 shadow-[0_18px_44px_-24px_rgba(46,14,10,0.9)]',
    overlayRight: 'from-[#33110C]/95 via-[#3E1812]/85 to-[#57281F]/24',
    overlayVertical: 'from-[#2B0D09]/80 via-[#2B0D09]/10 to-[#2B0D09]/25',
    topLine: 'from-[#F6B27A] via-[#FBE0C4]/70 to-transparent',
    eyebrowDot: 'bg-[#F6B27A]',
    eyebrowText: 'text-[#FBD9BC]',
    description: 'text-[#FCE6D6]/90',
    statCard: 'border-white/15 bg-[#3A1511]/45',
    statLabel: 'text-[#FCE6D6]/85',
    statUnit: 'text-[#FCE6D6]/75',
    footnote: 'text-[#FCE6D6]/85',
    leaf: 'text-[#FBE0C4]/30',
  },
  // 분실물 — 딥 틸/오션 블루 + 민트·아쿠아
  lostfound: {
    image: 'hero-lostfound.jpg',
    imageClass: 'object-[78%_54%] opacity-[0.64]',
    section: 'bg-[#0C3A44] ring-[#17545F]/50 shadow-[0_18px_44px_-24px_rgba(4,38,45,0.9)]',
    overlayRight: 'from-[#052A33]/95 via-[#0A333C]/80 to-[#124A55]/22',
    overlayVertical: 'from-[#04232A]/80 via-[#04232A]/10 to-[#04232A]/25',
    topLine: 'from-[#7FE3D4] via-[#CFF5EE]/70 to-transparent',
    eyebrowDot: 'bg-[#7FE3D4]',
    eyebrowText: 'text-[#C9F3EB]',
    description: 'text-[#DDFAF4]/90',
    statCard: 'border-white/15 bg-[#06272E]/45',
    statLabel: 'text-[#DDFAF4]/85',
    statUnit: 'text-[#DDFAF4]/75',
    footnote: 'text-[#DDFAF4]/85',
    leaf: 'text-[#CFF5EE]/30',
  },
  // 건의함 — 딥 플럼/바이올렛 + 라벤더·로즈
  suggestions: {
    image: 'hero-suggestions.jpg',
    imageClass: 'object-[74%_62%] opacity-[0.82]',
    section: 'bg-[#3F1F4A] ring-[#5F3269]/50 shadow-[0_18px_44px_-24px_rgba(34,10,42,0.9)]',
    overlayRight: 'from-[#280D33]/94 via-[#331441]/70 to-[#4C2559]/10',
    overlayVertical: 'from-[#220C2B]/70 via-[#220C2B]/5 to-[#220C2B]/20',
    topLine: 'from-[#D9B8F0] via-[#F5DDE9]/70 to-transparent',
    eyebrowDot: 'bg-[#D9B8F0]',
    eyebrowText: 'text-[#F1DDF7]',
    description: 'text-[#F6E8FA]/90',
    statCard: 'border-white/15 bg-[#2B1035]/45',
    statLabel: 'text-[#F3E2F8]/85',
    statUnit: 'text-[#F3E2F8]/75',
    footnote: 'text-[#F3E2F8]/85',
    leaf: 'text-[#F5DDE9]/30',
  },
}

/** 은행잎 장식 — 교목(은행나무) 모티프 */
function GinkgoLeaf({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className} fill="currentColor">
      <path d="M12 2.6c3.2 2.4 7.4 4.9 7.4 9.6a7.4 7.4 0 0 1-14.8 0C4.6 7.5 8.8 5 12 2.6Z" opacity=".9" />
      <path d="M12 12.4v8.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" fill="none" />
    </svg>
  )
}

/**
 * 각 탭 상단 히어로 카드 — 탭마다 다른 컬러 팔레트와 메인 일러스트를 쓰되
 * 카드 틀·교표·은행잎·유리 질감 통계 카드는 같게 유지해 톤은 하나로 묶습니다.
 */
export function PageHero({
  theme = 'meals',
  eyebrow,
  title,
  description,
  action,
  stats,
  footnote,
  className,
}: {
  /** 카테고리별 테마 — 배경색·포인트 컬러·메인 일러스트를 결정합니다. */
  theme?: HeroTheme
  eyebrow: ReactNode
  title: string
  description?: ReactNode
  action?: ReactNode
  stats?: HeroStat[]
  footnote?: ReactNode
  className?: string
}) {
  const palette = PALETTES[theme]

  return (
    <section
      className={classNames(
        'relative isolate overflow-hidden rounded-[26px] text-white',
        palette.section,
        className,
      )}
    >
      {/* 탭별 메인 일러스트 배경 */}
      <img
        src={heroImage(palette.image)}
        alt=""
        aria-hidden="true"
        className={classNames(
          'pointer-events-none absolute inset-0 h-full w-full object-cover',
          palette.imageClass,
        )}
      />
      {/* 가독성 확보용 그라데이션 블렌드 */}
      <div
        className={classNames(
          'pointer-events-none absolute inset-0 bg-gradient-to-r',
          palette.overlayRight,
        )}
      />
      <div
        className={classNames(
          'pointer-events-none absolute inset-0 bg-gradient-to-t',
          palette.overlayVertical,
        )}
      />
      {/* 하단 안전 띠 — 통계 카드·footnote 글자가 밝은 일러스트 위에 올라가도 읽히도록 */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/45 via-black/15 to-transparent" />
      {/* 교표 워터마크 */}
      <img
        src={EMBLEM_SRC}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-7 top-1/2 h-44 w-44 -translate-y-1/2 opacity-[0.06]"
      />
      {/* 상단 포인트 라인 + 은행잎 장식 */}
      <div
        className={classNames(
          'pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r',
          palette.topLine,
        )}
      />
      <GinkgoLeaf
        className={classNames('pointer-events-none absolute right-4 top-3 h-5 w-5', palette.leaf)}
      />
      <GinkgoLeaf
        className={classNames(
          'pointer-events-none absolute right-10 top-9 h-3.5 w-3.5 rotate-12',
          palette.leaf,
        )}
      />

      <div className="relative px-5 py-5 sm:px-6 sm:py-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p
              className={classNames(
                'flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.09em]',
                palette.eyebrowText,
              )}
            >
              <span
                className={classNames('inline-block h-[5px] w-[5px] rounded-full', palette.eyebrowDot)}
              />
              {eyebrow}
            </p>
            <h1 className="mt-1.5 text-[21px] font-bold leading-tight tracking-[-0.01em] drop-shadow-[0_1px_6px_rgba(0,0,0,0.35)] sm:text-[23px]">
              {title}
            </h1>
            {description && (
              <p
                className={classNames(
                  'mt-1.5 max-w-[34rem] text-[12.5px] leading-relaxed drop-shadow-[0_1px_4px_rgba(0,0,0,0.5)]',
                  palette.description,
                )}
              >
                {description}
              </p>
            )}
          </div>
          {action && <div className="shrink-0 pt-0.5">{action}</div>}
        </div>

        {stats && stats.length > 0 && (
          <div className="mt-4 grid grid-cols-3 gap-2">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className={classNames(
                  'rounded-2xl border px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.10)] backdrop-blur-[6px]',
                  palette.statCard,
                )}
              >
                <p className={classNames('truncate text-[10.5px] font-medium', palette.statLabel)}>
                  {stat.label}
                </p>
                <p className="mt-0.5 text-lg font-bold leading-tight text-white">
                  {stat.value}
                  {stat.unit && (
                    <span className={classNames('ml-0.5 text-[11px] font-medium', palette.statUnit)}>
                      {stat.unit}
                    </span>
                  )}
                </p>
              </div>
            ))}
          </div>
        )}

        {footnote && (
          <p className={classNames('mt-2.5 truncate text-[11.5px]', palette.footnote)}>{footnote}</p>
        )}
      </div>
    </section>
  )
}
