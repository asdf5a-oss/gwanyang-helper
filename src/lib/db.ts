import { isSupabaseEnabled, supabase } from './supabase'
import {
  seedAssessments,
  seedCouncilPosts,
  seedLostFound,
  seedMealRequests,
  seedMealRequestVotes,
  seedMealVotes,
  seedSuggestions,
} from './seed'
import type {
  Assessment,
  CouncilPost,
  Grade,
  LostFoundItem,
  MealRating,
  MealRequest,
  MealRequestStatus,
  MealRequestVote,
  MealVote,
  Suggestion,
  SuggestionStatus,
} from './types'
import { uid } from './utils'

const KEY = {
  assessments: 'gwanyang-helper:assessments:v2',
  council: 'gwanyang-helper:council:v1',
  lostFound: 'gwanyang-helper:lost-found:v1',
  suggestions: 'gwanyang-helper:suggestions:v1',
  mealVotes: 'gwanyang-helper:meal-votes:v1',
  mealRequests: 'gwanyang-helper:meal-requests:v1',
  mealRequestVotes: 'gwanyang-helper:meal-request-votes:v1',
}

const VOTER_ID_KEY = 'gwanyang-helper:voter-id'

export type DataMode = 'supabase' | 'demo'

export const dataMode: DataMode = isSupabaseEnabled ? 'supabase' : 'demo'

/* ------------------------------------------------------------------ */
/* localStorage (데모) 유틸                                            */
/* ------------------------------------------------------------------ */

function readLocal<T>(key: string, seed: () => T[]): T[] {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) {
      const seeded = seed()
      localStorage.setItem(key, JSON.stringify(seeded))
      return seeded
    }
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as T[]) : seed()
  } catch {
    return seed()
  }
}

function writeLocal<T>(key: string, rows: T[]): T[] {
  try {
    localStorage.setItem(key, JSON.stringify(rows))
    return rows
  } catch {
    throw new Error('저장 공간이 부족합니다. 사진 용량을 줄이거나 오래된 글을 삭제해 주세요.')
  }
}

/* ------------------------------------------------------------------ */
/* 행 변환 (snake_case <-> camelCase)                                  */
/* ------------------------------------------------------------------ */

type Row = Record<string, unknown>

function mapAssessment(row: Row): Assessment {
  return {
    id: String(row.id),
    grade: Number(row.grade) as Grade,
    subject: String(row.subject ?? ''),
    title: String(row.title ?? ''),
    content: String(row.content ?? ''),
    startDate: String(row.start_date ?? ''),
    endDate: String(row.end_date ?? ''),
    teacher: row.teacher ? String(row.teacher) : undefined,
    attachments: Array.isArray(row.attachments) ? (row.attachments as Assessment['attachments']) : [],
    createdAt: String(row.created_at ?? new Date().toISOString()),
  }
}

function mapCouncil(row: Row): CouncilPost {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    content: String(row.content ?? ''),
    category: (row.category ?? '공지') as CouncilPost['category'],
    status: (row.status ?? '예정') as CouncilPost['status'],
    eventDate: row.event_date ? String(row.event_date) : undefined,
    author: String(row.author ?? '학생회'),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  }
}

function mapLostFound(row: Row): LostFoundItem {
  return {
    id: String(row.id),
    kind: (row.kind ?? '습득했어요') as LostFoundItem['kind'],
    itemName: String(row.item_name ?? ''),
    place: String(row.place ?? ''),
    description: String(row.description ?? ''),
    photoUrl: row.photo_url ? String(row.photo_url) : undefined,
    author: String(row.author ?? '익명'),
    contact: row.contact ? String(row.contact) : undefined,
    storage: row.storage ? String(row.storage) : undefined,
    resolved: Boolean(row.resolved),
    answer: row.answer ? String(row.answer) : undefined,
    answeredAt: row.answered_at ? String(row.answered_at) : undefined,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  }
}

function mapSuggestion(row: Row): Suggestion {
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    content: String(row.content ?? ''),
    category: (row.category ?? '기타') as Suggestion['category'],
    anonymous: Boolean(row.anonymous),
    grade: row.grade === null || row.grade === undefined ? null : (Number(row.grade) as Grade),
    nickname: row.nickname ? String(row.nickname) : null,
    secret: Boolean(row.secret),
    status: (row.status ?? '검토중') as SuggestionStatus,
    answer: row.answer ? String(row.answer) : null,
    answeredAt: row.answered_at ? String(row.answered_at) : null,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  }
}

function byDateDesc(a: { createdAt: string }, b: { createdAt: string }) {
  return b.createdAt.localeCompare(a.createdAt)
}

function mapMealVote(row: Row): MealVote {
  return {
    id: String(row.id),
    mealDate: String(row.meal_date ?? '').slice(0, 10),
    rating: (row.rating ?? '괜찮아요') as MealRating,
    voterId: String(row.voter_id ?? ''),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  }
}

function mapMealRequest(row: Row): MealRequest {
  return {
    id: String(row.id),
    menu: String(row.menu ?? ''),
    reason: String(row.reason ?? ''),
    nickname: row.nickname ? String(row.nickname) : null,
    status: (row.status ?? '검토중') as MealRequestStatus,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  }
}

function mapMealRequestVote(row: Row): MealRequestVote {
  return {
    id: String(row.id),
    requestId: String(row.request_id ?? ''),
    voterId: String(row.voter_id ?? ''),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  }
}

/* ------------------------------------------------------------------ */
/* 수행평가                                                            */
/* ------------------------------------------------------------------ */

export async function listAssessments(): Promise<Assessment[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('assessments')
      .select('*')
      .order('end_date', { ascending: true })
    if (error) throw new Error(error.message)
    return ((data ?? []) as Row[]).map(mapAssessment)
  }
  return readLocal<Assessment>(KEY.assessments, seedAssessments).sort((a, b) =>
    a.endDate.localeCompare(b.endDate),
  )
}

export async function saveAssessment(input: Omit<Assessment, 'id' | 'createdAt'>, id?: string) {
  if (supabase) {
    const payload = {
      grade: input.grade,
      subject: input.subject,
      title: input.title,
      content: input.content,
      start_date: input.startDate,
      end_date: input.endDate,
      teacher: input.teacher ?? null,
      attachments: input.attachments,
    }
    if (id) {
      const { error } = await supabase.from('assessments').update(payload).eq('id', id)
      if (error) throw new Error(error.message)
      return
    }
    const { error } = await supabase.from('assessments').insert(payload)
    if (error) throw new Error(error.message)
    return
  }

  const rows = readLocal<Assessment>(KEY.assessments, seedAssessments)
  if (id) {
    writeLocal(
      KEY.assessments,
      rows.map((row) =>
        row.id === id ? { ...row, ...input, id, createdAt: row.createdAt } : row,
      ),
    )
    return
  }
  writeLocal(KEY.assessments, [
    ...rows,
    { ...input, id: uid(), createdAt: new Date().toISOString() },
  ])
}

export async function deleteAssessment(id: string) {
  if (supabase) {
    const { error } = await supabase.from('assessments').delete().eq('id', id)
    if (error) throw new Error(error.message)
    return
  }
  writeLocal(
    KEY.assessments,
    readLocal<Assessment>(KEY.assessments, seedAssessments).filter((row) => row.id !== id),
  )
}

/* ------------------------------------------------------------------ */
/* 학생회                                                              */
/* ------------------------------------------------------------------ */

export async function listCouncilPosts(): Promise<CouncilPost[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('council_posts')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return ((data ?? []) as Row[]).map(mapCouncil)
  }
  return readLocal<CouncilPost>(KEY.council, seedCouncilPosts).sort(byDateDesc)
}

export async function saveCouncilPost(
  input: Omit<CouncilPost, 'id' | 'createdAt'>,
  id?: string,
) {
  if (supabase) {
    const payload = {
      title: input.title,
      content: input.content,
      category: input.category,
      status: input.status,
      event_date: input.eventDate ?? null,
      author: input.author,
    }
    if (id) {
      const { error } = await supabase.from('council_posts').update(payload).eq('id', id)
      if (error) throw new Error(error.message)
      return
    }
    const { error } = await supabase.from('council_posts').insert(payload)
    if (error) throw new Error(error.message)
    return
  }
  const rows = readLocal<CouncilPost>(KEY.council, seedCouncilPosts)
  if (id) {
    writeLocal(
      KEY.council,
      rows.map((row) => (row.id === id ? { ...row, ...input, id, createdAt: row.createdAt } : row)),
    )
    return
  }
  writeLocal(KEY.council, [...rows, { ...input, id: uid(), createdAt: new Date().toISOString() }])
}

export async function deleteCouncilPost(id: string) {
  if (supabase) {
    const { error } = await supabase.from('council_posts').delete().eq('id', id)
    if (error) throw new Error(error.message)
    return
  }
  writeLocal(
    KEY.council,
    readLocal<CouncilPost>(KEY.council, seedCouncilPosts).filter((row) => row.id !== id),
  )
}

/* ------------------------------------------------------------------ */
/* 분실물                                                              */
/* ------------------------------------------------------------------ */

export async function listLostFound(): Promise<LostFoundItem[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('lost_found')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return ((data ?? []) as Row[]).map(mapLostFound)
  }
  return readLocal<LostFoundItem>(KEY.lostFound, seedLostFound).sort(byDateDesc)
}

export async function createLostFound(input: Omit<LostFoundItem, 'id' | 'createdAt' | 'resolved'>) {
  if (supabase) {
    const { error } = await supabase.from('lost_found').insert({
      kind: input.kind,
      item_name: input.itemName,
      place: input.place,
      description: input.description,
      photo_url: input.photoUrl ?? null,
      author: input.author,
      contact: input.contact ?? null,
      storage: input.storage ?? null,
      resolved: false,
    })
    if (error) throw new Error(error.message)
    return
  }
  const rows = readLocal<LostFoundItem>(KEY.lostFound, seedLostFound)
  writeLocal(KEY.lostFound, [
    { ...input, id: uid(), resolved: false, createdAt: new Date().toISOString() },
    ...rows,
  ])
}

export async function setLostFoundResolved(id: string, resolved: boolean) {
  if (supabase) {
    const { error } = await supabase.from('lost_found').update({ resolved }).eq('id', id)
    if (error) throw new Error(error.message)
    return
  }
  writeLocal(
    KEY.lostFound,
    readLocal<LostFoundItem>(KEY.lostFound, seedLostFound).map((row) =>
      row.id === id ? { ...row, resolved } : row,
    ),
  )
}

/** 학생회·선생님이 분실물 글에 안내(답변)를 남깁니다. */
export async function answerLostFound(id: string, answer: string) {
  const answeredAt = new Date().toISOString()
  if (supabase) {
    const { error } = await supabase
      .from('lost_found')
      .update({ answer, answered_at: answeredAt })
      .eq('id', id)
    if (error) throw new Error(error.message)
    return
  }
  writeLocal(
    KEY.lostFound,
    readLocal<LostFoundItem>(KEY.lostFound, seedLostFound).map((row) =>
      row.id === id ? { ...row, answer, answeredAt } : row,
    ),
  )
}

export async function deleteLostFound(id: string) {
  if (supabase) {
    const { error } = await supabase.from('lost_found').delete().eq('id', id)
    if (error) throw new Error(error.message)
    return
  }
  writeLocal(
    KEY.lostFound,
    readLocal<LostFoundItem>(KEY.lostFound, seedLostFound).filter((row) => row.id !== id),
  )
}

/* ------------------------------------------------------------------ */
/* 건의함                                                              */
/* ------------------------------------------------------------------ */

export async function listSuggestions(): Promise<Suggestion[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('suggestions')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return ((data ?? []) as Row[]).map(mapSuggestion)
  }
  return readLocal<Suggestion>(KEY.suggestions, seedSuggestions).sort(byDateDesc)
}

export async function createSuggestion(
  input: Omit<Suggestion, 'id' | 'createdAt' | 'status' | 'answer' | 'answeredAt'>,
) {
  if (supabase) {
    const { error } = await supabase.from('suggestions').insert({
      title: input.title,
      content: input.content,
      category: input.category,
      anonymous: input.anonymous,
      grade: input.anonymous ? null : input.grade,
      nickname: input.anonymous ? null : input.nickname,
      secret: input.secret,
      status: '검토중',
    })
    if (error) throw new Error(error.message)
    return
  }
  const rows = readLocal<Suggestion>(KEY.suggestions, seedSuggestions)
  writeLocal(KEY.suggestions, [
    {
      ...input,
      id: uid(),
      status: '검토중',
      answer: null,
      answeredAt: null,
      createdAt: new Date().toISOString(),
    },
    ...rows,
  ])
}

export async function updateSuggestion(
  id: string,
  patch: Partial<Pick<Suggestion, 'status' | 'answer' | 'answeredAt'>>,
) {
  if (supabase) {
    const payload: Row = {}
    if (patch.status !== undefined) payload.status = patch.status
    if (patch.answer !== undefined) payload.answer = patch.answer
    if (patch.answeredAt !== undefined) payload.answered_at = patch.answeredAt
    const { error } = await supabase.from('suggestions').update(payload).eq('id', id)
    if (error) throw new Error(error.message)
    return
  }
  writeLocal(
    KEY.suggestions,
    readLocal<Suggestion>(KEY.suggestions, seedSuggestions).map((row) =>
      row.id === id ? { ...row, ...patch } : row,
    ),
  )
}

export async function deleteSuggestion(id: string) {
  if (supabase) {
    const { error } = await supabase.from('suggestions').delete().eq('id', id)
    if (error) throw new Error(error.message)
    return
  }
  writeLocal(
    KEY.suggestions,
    readLocal<Suggestion>(KEY.suggestions, seedSuggestions).filter((row) => row.id !== id),
  )
}

/* ------------------------------------------------------------------ */
/* 급식 만족도 투표                                                    */
/* ------------------------------------------------------------------ */

/** 기기(브라우저·PWA)마다 고유한 투표자 ID — 한 번 만들면 계속 같은 값을 씁니다. */
export function getVoterId(): string {
  try {
    const saved = localStorage.getItem(VOTER_ID_KEY)
    if (saved) return saved
    const next = uid()
    localStorage.setItem(VOTER_ID_KEY, next)
    return next
  } catch {
    return 'storage-unavailable'
  }
}

export async function listMealVotes(from: string, to: string): Promise<MealVote[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('meal_votes')
      .select('*')
      .gte('meal_date', from)
      .lte('meal_date', to)
    if (error) throw new Error(error.message)
    return ((data ?? []) as Row[]).map(mapMealVote)
  }
  return readLocal<MealVote>(KEY.mealVotes, seedMealVotes).filter(
    (vote) => vote.mealDate >= from && vote.mealDate <= to,
  )
}

/**
 * 급식 만족도 투표 — 같은 날짜(meal_date)에 기기(voter_id)당 딱 1표.
 * 이미 투표했다면 아무것도 바꾸지 않고 false 를 돌려줍니다. (재투표·변경 불가)
 */
export async function saveMealVote(mealDate: string, rating: MealRating): Promise<boolean> {
  const voterId = getVoterId()
  if (supabase) {
    const { data, error } = await supabase
      .from('meal_votes')
      .select('id')
      .eq('meal_date', mealDate)
      .eq('voter_id', voterId)
      .maybeSingle()
    if (error) throw new Error(error.message)
    if (data) return false

    const { error: insertError } = await supabase
      .from('meal_votes')
      .insert({ meal_date: mealDate, rating, voter_id: voterId })
    if (insertError) {
      if (insertError.code === '23505') return false
      throw new Error(insertError.message)
    }
    return true
  }

  const rows = readLocal<MealVote>(KEY.mealVotes, seedMealVotes)
  if (rows.some((vote) => vote.mealDate === mealDate && vote.voterId === voterId)) return false
  writeLocal(KEY.mealVotes, [
    ...rows,
    { id: uid(), mealDate, rating, voterId, createdAt: new Date().toISOString() },
  ])
  return true
}

/* ------------------------------------------------------------------ */
/* 희망 급식 메뉴 신청 · 투표 취합                                     */
/* ------------------------------------------------------------------ */

export async function listMealRequests(): Promise<MealRequest[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('meal_requests')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw new Error(error.message)
    return ((data ?? []) as Row[]).map(mapMealRequest)
  }
  return readLocal<MealRequest>(KEY.mealRequests, seedMealRequests).sort(byDateDesc)
}

export async function createMealRequest(input: {
  menu: string
  reason: string
  nickname: string | null
}) {
  if (supabase) {
    const { error } = await supabase.from('meal_requests').insert({
      menu: input.menu,
      reason: input.reason,
      nickname: input.nickname,
      status: '검토중',
    })
    if (error) throw new Error(error.message)
    return
  }
  const rows = readLocal<MealRequest>(KEY.mealRequests, seedMealRequests)
  writeLocal(KEY.mealRequests, [
    { ...input, id: uid(), status: '검토중', createdAt: new Date().toISOString() },
    ...rows,
  ])
}

/** 희망 메뉴 득표 이력 — (request_id, voter_id) 조합으로 기기당 1표만 남습니다. */
export async function listMealRequestVotes(): Promise<MealRequestVote[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('meal_request_votes')
      .select('*')
      .order('created_at', { ascending: true })
    if (error) throw new Error(error.message)
    return ((data ?? []) as Row[]).map(mapMealRequestVote)
  }
  return readLocal<MealRequestVote>(KEY.mealRequestVotes, seedMealRequestVotes)
}

/**
 * 희망 메뉴에 기기당 딱 1표. 이미 투표한 메뉴면 false (중복·취소 반복 불가).
 */
export async function voteMealRequest(requestId: string): Promise<boolean> {
  const voterId = getVoterId()
  if (supabase) {
    const { data, error } = await supabase
      .from('meal_request_votes')
      .select('id')
      .eq('request_id', requestId)
      .eq('voter_id', voterId)
      .maybeSingle()
    if (error) throw new Error(error.message)
    if (data) return false

    const { error: insertError } = await supabase
      .from('meal_request_votes')
      .insert({ request_id: requestId, voter_id: voterId })
    if (insertError) {
      if (insertError.code === '23505') return false
      throw new Error(insertError.message)
    }
    return true
  }

  const rows = readLocal<MealRequestVote>(KEY.mealRequestVotes, seedMealRequestVotes)
  if (rows.some((vote) => vote.requestId === requestId && vote.voterId === voterId)) return false
  writeLocal(KEY.mealRequestVotes, [
    ...rows,
    { id: uid(), requestId, voterId, createdAt: new Date().toISOString() },
  ])
  return true
}

export async function updateMealRequestStatus(id: string, status: MealRequestStatus) {
  if (supabase) {
    const { error } = await supabase.from('meal_requests').update({ status }).eq('id', id)
    if (error) throw new Error(error.message)
    return
  }
  writeLocal(
    KEY.mealRequests,
    readLocal<MealRequest>(KEY.mealRequests, seedMealRequests).map((row) =>
      row.id === id ? { ...row, status } : row,
    ),
  )
}

export async function deleteMealRequest(id: string) {
  if (supabase) {
    const { error: voteError } = await supabase
      .from('meal_request_votes')
      .delete()
      .eq('request_id', id)
    if (voteError) throw new Error(voteError.message)
    const { error } = await supabase.from('meal_requests').delete().eq('id', id)
    if (error) throw new Error(error.message)
    return
  }
  writeLocal(
    KEY.mealRequests,
    readLocal<MealRequest>(KEY.mealRequests, seedMealRequests).filter((row) => row.id !== id),
  )
  writeLocal(
    KEY.mealRequestVotes,
    readLocal<MealRequestVote>(KEY.mealRequestVotes, seedMealRequestVotes).filter(
      (vote) => vote.requestId !== id,
    ),
  )
}

/** 데모 모드에서 예시 데이터를 처음 상태로 되돌립니다. */
export function resetDemoData() {
  if (supabase) return
  Object.values(KEY).forEach((key) => localStorage.removeItem(key))
}
