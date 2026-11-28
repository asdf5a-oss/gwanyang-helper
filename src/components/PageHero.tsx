import type { ReactNode } from 'react'
import { classNames } from '../lib/utils'

/** 관양중 캠퍼스 일러스트 — 배포 경로(GitHub Pages 하위 경로)에서도 찾을 수 있게 BASE_URL 기준으로 불러옵니다. */
const CAMPUS_ILLUSTRATION = `${import.meta.env.BASE_URL}images/campus-illustration.jpg`
const EMBLEM_SRC = `${import.meta.env.BASE_URL}icons/kwanyang-emblem.png`

export type HeroStat = {
  label: string
  value: ReactNode
  unit?: string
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
 * 각 탭 상단 히어로 카드 — 진녹색 바탕 위에 관양중 캠퍼스 일러스트를 은은하게 깔고
 * 교표·은행잎 디테일과 유리 질감 통계 카드를 얹어 가독성은 그대로 유지합니다.
 */
export function PageHero({
  eyebrow,
  title,
  description,
  action,
  stats,
  footnote,
  className,
}: {
  eyebrow: ReactNode
  title: string
  description?: ReactNode
  action?: ReactNode
  stats?: HeroStat[]
  footnote?: ReactNode
  className?: string
}) {
  return (
    <section
      className={classNames(
        'relative isolate overflow-hidden rounded-[26px] bg-forest-800 text-white',
        'shadow-[0_18px_44px_-24px_rgba(10,46,34,0.85)] ring-1 ring-forest-700/40',
        className,
      )}
    >
      {/* 캠퍼스 일러스트 배경 */}
      <img
        src={CAMPUS_ILLUSTRATION}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[74%_58%] opacity-60"
      />
      {/* 가독성 확보용 그라데이션 블렌드 */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-forest-900/95 via-forest-900/78 to-forest-800/20" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-forest-900/80 via-forest-900/10 to-forest-900/25" />
      {/* 교표 워터마크 */}
      <img
        src={EMBLEM_SRC}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-7 top-1/2 h-44 w-44 -translate-y-1/2 opacity-[0.06]"
      />
      {/* 상단 골드 라인 + 은행잎 장식 */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-ginkgo-400 via-ginkgo-200/70 to-transparent" />
      <GinkgoLeaf className="pointer-events-none absolute right-4 top-3 h-5 w-5 text-ginkgo-200/35" />
      <GinkgoLeaf className="pointer-events-none absolute right-10 top-9 h-3.5 w-3.5 rotate-12 text-ginkgo-200/25" />

      <div className="relative px-5 py-5 sm:px-6 sm:py-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[10.5px] font-semibold tracking-[0.09em] text-ginkgo-200/95">
              <span className="inline-block h-[5px] w-[5px] rounded-full bg-ginkgo-300" />
              {eyebrow}
            </p>
            <h1 className="mt-1.5 text-[21px] font-bold leading-tight tracking-[-0.01em] drop-shadow-[0_1px_6px_rgba(10,46,34,0.35)] sm:text-[23px]">
              {title}
            </h1>
            {description && (
              <p className="mt-1.5 max-w-[34rem] text-[12.5px] leading-relaxed text-mint-100/90">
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
                className="rounded-2xl border border-white/15 bg-forest-900/40 px-3 py-2.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.10)] backdrop-blur-[6px]"
              >
                <p className="truncate text-[10.5px] font-medium text-mint-100/85">{stat.label}</p>
                <p className="mt-0.5 text-lg font-bold leading-tight text-white">
                  {stat.value}
                  {stat.unit && (
                    <span className="ml-0.5 text-[11px] font-medium text-mint-100/75">{stat.unit}</span>
                  )}
                </p>
              </div>
            ))}
          </div>
        )}

        {footnote && (
          <p className="mt-2.5 truncate text-[11.5px] text-mint-100/85">{footnote}</p>
        )}
      </div>
    </section>
  )
}
