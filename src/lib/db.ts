import { isSupabaseEnabled, supabase } from './supabase'
import { seedAssessments, seedCouncilPosts, seedLostFound, seedSuggestions } from './seed'
import type {
  Assessment,
  CouncilPost,
  Grade,
  LostFoundItem,
  Suggestion,
  SuggestionStatus,
} from './types'
import { uid } from './utils'

const KEY = {
  assessments: 'gwanyang-helper:assessments:v1',
  council: 'gwanyang-helper:council:v1',
  lostFound: 'gwanyang-helper:lost-found:v1',
  suggestions: 'gwanyang-helper:suggestions:v1',
}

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

/** 데모 모드에서 예시 데이터를 처음 상태로 되돌립니다. */
export function resetDemoData() {
  if (supabase) return
  Object.values(KEY).forEach((key) => localStorage.removeItem(key))
}
