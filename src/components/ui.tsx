import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { createPortal } from 'react-dom'
import { classNames } from '../lib/utils'
import { useTone } from './tone'
import { IconX } from './icons'

/* ------------------------------- Badge ------------------------------- */

type BadgeTone = 'brand' | 'mint' | 'gray' | 'green' | 'gold' | 'red' | 'outline' | 'purple'

const badgeTones: Record<BadgeTone, string> = {
  brand: 'bg-tone-700 text-white',
  mint: 'bg-mint-200 text-tone-700',
  gray: 'bg-slate-100 text-slate-600',
  green: 'bg-tone-100 text-tone-800 ring-1 ring-tone-200/70',
  gold: 'bg-ginkgo-100 text-ginkgo-700',
  red: 'bg-rose-100 text-rose-700',
  purple: 'bg-violet-100 text-violet-700',
  outline: 'border border-tone-200 text-tone-700 bg-white',
}

export function Badge({
  children,
  tone = 'gray',
  className,
}: {
  children: ReactNode
  tone?: BadgeTone
  className?: string
}) {
  return (
    <span
      className={classNames(
        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold leading-none',
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}

/* ------------------------------- Button ------------------------------ */

type ButtonVariant = 'primary' | 'soft' | 'ghost' | 'danger' | 'white'
type ButtonSize = 'sm' | 'md'

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    'bg-tone-700 text-white shadow-sm hover:bg-tone-600 active:bg-tone-800 disabled:bg-tone-300',
  soft: 'bg-mint-100 text-tone-600 hover:bg-tone-50 active:bg-mint-300 border border-mint-200',
  ghost: 'text-tone-700 hover:bg-tone-50 active:bg-tone-100',
  danger: 'bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-100',
  white: 'bg-white text-tone-800 border border-tone-100 shadow-sm hover:bg-tone-50',
}

const buttonSizes: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-[13px] rounded-xl gap-1.5',
  md: 'h-11 px-4 text-sm rounded-2xl gap-2',
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <button
      className={classNames(
        'inline-flex items-center justify-center font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-70',
        buttonVariants[variant],
        buttonSizes[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}

/* ------------------------------- Modal ------------------------------- */

export function Modal({
  open,
  title,
  description,
  onClose,
  children,
  footer,
  hero,
}: {
  open: boolean
  title: string
  description?: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  /** 상단 배너(이미지 + 교표). 주면 기본 헤더 대신 배너 아래에 제목·설명을 놓습니다. */
  hero?: ReactNode
}) {
  const tone = useTone()

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  if (!open) return null

  /* body 에 바로 렌더링 — 상위 요소의 transform/filter/backdrop-filter 때문에
     fixed 가 엉뚱한 기준을 잡아 모달이 화면 밖으로 밀리는 것을 막습니다.
     포털로 빠지면 CSS 변수 상속이 끊기므로, 열린 탭의 톤을 data-tone 으로 직접 붙여 줍니다. */
  return createPortal(
    <div
      data-tone={tone ?? undefined}
      className="safe-top fixed inset-0 z-[70] flex items-end justify-center overflow-x-hidden sm:items-center"
    >
      <button
        aria-label="닫기"
        className="absolute inset-0 bg-tone-900/45 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="safe-bottom relative z-10 mx-auto box-border flex max-h-full w-[calc(100vw-1.5rem)] min-w-0 max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:max-h-[92vh] sm:rounded-3xl">
        {hero ? (
          <>
            <div className="relative shrink-0">
              {hero}
              <button
                onClick={onClose}
                aria-label="닫기"
                className="absolute right-3 top-3 rounded-full bg-tone-900/45 p-1.5 text-white ring-1 ring-white/25 backdrop-blur-sm transition hover:bg-tone-900/65"
              >
                <IconX width={17} height={17} />
              </button>
            </div>
            <div className="shrink-0 px-5 pb-1 pt-[26px]">
              <h2 className="text-[17px] font-bold leading-snug text-tone-900">{title}</h2>
              {description && <p className="mt-1 text-xs leading-relaxed text-slate-500">{description}</p>}
            </div>
          </>
        ) : (
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-bold text-tone-900">{title}</h2>
              {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
            </div>
            <button
              onClick={onClose}
              aria-label="닫기"
              className="-mr-1 -mt-1 rounded-full p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
            >
              <IconX width={18} height={18} />
            </button>
          </div>
        )}
        <div className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-5 py-4 [overflow-wrap:anywhere]">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}

/* ------------------------------- Form -------------------------------- */

export const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-tone-900 placeholder:text-slate-400 focus:border-tone-400 focus:outline-none focus:ring-2 focus:ring-mint-200'

export const labelClass = 'mb-1.5 block text-[12px] font-semibold text-slate-600'

export function Field({
  label,
  required,
  hint,
  children,
  className,
}: {
  label: string
  required?: boolean
  hint?: string
  children: ReactNode
  className?: string
}) {
  return (
    <label className={classNames('block', className)}>
      <span className={labelClass}>
        {label}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  )
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={classNames(inputClass, props.className)} />
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={classNames(inputClass, 'min-h-[96px] resize-y', props.className)} />
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={classNames(inputClass, 'appearance-none bg-[length:16px] pr-8', props.className)}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'right 10px center',
        ...props.style,
      }}
    />
  )
}

export function Checkbox({
  checked,
  onChange,
  label,
  description,
}: {
  checked: boolean
  onChange: (next: boolean) => void
  label: string
  description?: string
}) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 px-3 py-2.5 transition hover:border-tone-300">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-tone-500 accent-tone-500"
      />
      <span>
        <span className="block text-[13px] font-semibold text-tone-800">{label}</span>
        {description && <span className="mt-0.5 block text-[11px] text-slate-500">{description}</span>}
      </span>
    </label>
  )
}

/* ------------------------------ Misc --------------------------------- */

export function Chip({
  active,
  children,
  onClick,
}: {
  active: boolean
  children: ReactNode
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      className={classNames(
        'shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition',
        active
          ? 'bg-tone-700 text-white shadow-sm'
          : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-tone-50 hover:text-tone-800',
      )}
    >
      {children}
    </button>
  )
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white/70 px-6 py-12 text-center">
      {icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-mint-100 text-tone-500">
          {icon}
        </div>
      )}
      <p className="text-sm font-semibold text-tone-800">{title}</p>
      {description && <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function SectionHeading({
  title,
  subtitle,
  right,
}: {
  title: string
  subtitle?: string
  right?: ReactNode
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-[15px] font-bold text-tone-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}
