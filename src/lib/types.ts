export type Grade = 1 | 2 | 3

export const GRADES: Grade[] = [1, 2, 3]

export const SUBJECTS = [
  '국어',
  '영어',
  '수학',
  '사회',
  '과학',
  '역사',
  '도덕',
  '기술가정',
  '정보',
  '체육',
  '음악',
  '미술',
  '한문',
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

export type Role = 'teacher' | 'council'
