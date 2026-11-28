export type Grade = 1 | 2 | 3

export const GRADES: Grade[] = [1, 2, 3]

export const SUBJECTS = [
  '국어',
  '도덕',
  '사회',
  '역사',
  '수학',
  '과학',
  '기술·가정',
  '정보',
  '체육',
  '음악',
  '미술',
  '영어',
  '한문',
  '생활 중국어',
  '미래사회와 진로',
  '진로와 직업',
] as const

export type Subject = (typeof SUBJECTS)[number]

export interface Attachment {
  name: string
  url: string
  kind: 'link' | 'file'
  size?: number
}

export interface Assessment {
  id: string
  grade: Grade
  subject: string
  title: string
  content: string
  startDate: string
  endDate: string
  teacher?: string
  attachments: Attachment[]
  createdAt: string
}

export type CouncilStatus = '예정' | '진행 중' | '완료'

export const COUNCIL_STATUSES: CouncilStatus[] = ['예정', '진행 중', '완료']

export type CouncilCategory = '행사' | '공지' | '활동'

export const COUNCIL_CATEGORIES: CouncilCategory[] = ['행사', '공지', '활동']

export interface CouncilPost {
  id: string
  title: string
  content: string
  category: CouncilCategory
  status: CouncilStatus
  eventDate?: string
  author: string
  createdAt: string
}

export type LostFoundKind = '찾아요' | '습득했어요'

export interface LostFoundItem {
  id: string
  kind: LostFoundKind
  itemName: string
  place: string
  description: string
  photoUrl?: string
  author: string
  contact?: string
  storage?: string
  resolved: boolean
  /** 학생회·선생님이 남기는 안내·답변 */
  answer?: string
  answeredAt?: string
  createdAt: string
}

export type SuggestionCategory = '급식' | '시설' | '학교생활' | '기타'

export const SUGGESTION_CATEGORIES: SuggestionCategory[] = ['급식', '시설', '학교생활', '기타']

export type SuggestionStatus = '검토중' | '반영완료'

export interface Suggestion {
  id: string
  title: string
  content: string
  category: SuggestionCategory
  anonymous: boolean
  grade: Grade | null
  nickname: string | null
  secret: boolean
  status: SuggestionStatus
  answer: string | null
  answeredAt: string | null
  createdAt: string
}

export type Role = 'student' | 'council' | 'teacher' | 'admin'

/* ------------------------------------------------------------------ */
/* 급식 · 투표                                                         */
/* ------------------------------------------------------------------ */

export type MealRating = '최고예요' | '괜찮아요' | '아쉬워요'

export const MEAL_RATINGS: MealRating[] = ['최고예요', '괜찮아요', '아쉬워요']

export const MEAL_RATING_META: Record<
  MealRating,
  { emoji: string; hint: string; bar: string; active: string }
> = {
  최고예요: {
    emoji: '👍',
    hint: '또 먹고 싶어요',
    bar: 'bg-forest-500',
    active: 'border-forest-500 bg-mint-100 text-forest-900',
  },
  괜찮아요: {
    emoji: '😊',
    hint: '무난했어요',
    bar: 'bg-ginkgo-400',
    active: 'border-ginkgo-400 bg-ginkgo-50 text-forest-900',
  },
  아쉬워요: {
    emoji: '😅',
    hint: '다음엔 달라요',
    bar: 'bg-slate-400',
    active: 'border-slate-400 bg-slate-50 text-forest-900',
  },
}

export interface MealVote {
  id: string
  mealDate: string
  rating: MealRating
  voterId: string
  createdAt: string
}

export type MealRequestStatus = '검토중' | '영양사님 전달' | '식단 반영'

export const MEAL_REQUEST_STATUSES: MealRequestStatus[] = ['검토중', '영양사님 전달', '식단 반영']

export interface MealRequest {
  id: string
  menu: string
  reason: string
  nickname: string | null
  status: MealRequestStatus
  createdAt: string
}

/** 희망 메뉴에 누가(어느 기기가) 투표했는지 남기는 이력 — (request_id, voter_id) 1회만 */
export interface MealRequestVote {
  id: string
  requestId: string
  voterId: string
  createdAt: string
}
