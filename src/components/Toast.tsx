import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { classNames } from '../lib/utils'
import { IconCheck, IconInfo } from './icons'

type Tone = 'success' | 'info' | 'error'

interface ToastItem {
  id: number
  message: string
  tone: Tone
}

interface ToastValue {
  toast: (message: string, tone?: Tone) => void
}

const ToastContext = createContext<ToastValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const seq = useRef(0)

  const toast = useCallback((message: string, tone: Tone = 'success') => {
    const id = ++seq.current
    setItems((prev) => [...prev, { id, message, tone }])
    window.setTimeout(() => {
      setItems((prev) => prev.filter((item) => item.id !== id))
    }, 2600)
  }, [])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-[calc(92px+env(safe-area-inset-bottom))] z-[80] flex flex-col items-center gap-2 px-4 lg:bottom-6 lg:items-end lg:pr-8">
        {items.map((item) => (
          <div
            key={item.id}
            className={classNames(
              'flex items-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold text-white shadow-lg',
              item.tone === 'success' && 'bg-forest-700',
              item.tone === 'info' && 'bg-forest-500',
              item.tone === 'error' && 'bg-rose-600',
            )}
          >
            {item.tone === 'success' ? (
              <IconCheck width={16} height={16} />
            ) : (
              <IconInfo width={16} height={16} />
            )}
            {item.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast 는 ToastProvider 안에서만 사용할 수 있습니다.')
  return ctx
}
