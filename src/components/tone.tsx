import { createContext, useContext, type ReactNode } from 'react'

/**
 * 탭별 테마 톤.
 * index.css 의 `[data-tone='…']` 블록이 --tone-* 와 --mint-* 변수를 바꾸고,
 * 본문의 모든 `tone-*` 클래스가 그 색을 따라갑니다.
 */
export type Tone = 'meals' | 'assessments' | 'council' | 'lostfound' | 'suggestions'

const ToneContext = createContext<Tone | null>(null)

/**
 * 화면 안쪽(모달 등 body 로 포털되는 요소까지)에 톤을 전달합니다.
 * CSS 변수는 DOM 조상에서 물려받으므로, 포털 요소에는 Modal 이 이 값을 data-tone 으로 붙여 줍니다.
 */
export function ToneProvider({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <ToneContext.Provider value={tone}>{children}</ToneContext.Provider>
}

export function useTone(): Tone | null {
  return useContext(ToneContext)
}
