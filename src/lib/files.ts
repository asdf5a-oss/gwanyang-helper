import { ATTACHMENT_BUCKET, supabase } from './supabase'
import type { Attachment } from './types'
import { formatBytes } from './utils'

const MAX_IMAGE_SIDE = 1280

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('파일을 읽지 못했습니다.'))
    reader.readAsDataURL(file)
  })
}

/** 사진은 브라우저에서 한 번 줄여 저장 공간(localStorage)을 아낍니다. */
async function compressImage(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/')) return file
  const dataUrl = await readAsDataUrl(file)
  const img = new Image()
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve()
    img.onerror = () => reject(new Error('이미지를 불러오지 못했습니다.'))
    img.src = dataUrl
  })
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(img.width, img.height))
  if (scale === 1 && file.size < 400_000) return file

  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.width * scale)
  canvas.height = Math.round(img.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return file
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.82),
  )
  return blob ?? file
}

function safeName(name: string): string {
  return name.replace(/[^\w.\-가-힣]/g, '_').slice(-60)
}

/**
 * 파일을 Storage(Supabase) 또는 data URL(데모)로 올리고 Attachment 를 돌려줍니다.
 */
export async function uploadFile(file: File): Promise<Attachment> {
  const blob = await compressImage(file)
  const finalName = file.type.startsWith('image/') ? file.name.replace(/\.[^.]+$/, '.jpg') : file.name

  if (supabase) {
    const path = `${new Date().toISOString().slice(0, 10)}/${Date.now()}-${safeName(finalName)}`
    const { error } = await supabase.storage.from(ATTACHMENT_BUCKET).upload(path, blob, {
      cacheControl: '3600',
      upsert: false,
      contentType: file.type.startsWith('image/') ? 'image/jpeg' : file.type,
    })
    if (error) throw new Error(`파일 업로드 실패: ${error.message}`)
    const { data } = supabase.storage.from(ATTACHMENT_BUCKET).getPublicUrl(path)
    return { name: finalName, url: data.publicUrl, kind: 'file', size: blob.size }
  }

  const dataUrl = await readAsDataUrl(blob)
  return {
    name: finalName,
    url: dataUrl,
    kind: 'file',
    size: blob.size,
  }
}

export function fileSummary(attachment: Attachment): string {
  const bits = [attachment.kind === 'link' ? '링크' : '파일']
  if (attachment.size) bits.push(formatBytes(attachment.size))
  return bits.join(' · ')
}

export function downloadAttachment(attachment: Attachment) {
  const a = document.createElement('a')
  a.href = attachment.url
  a.download = attachment.name
  a.target = '_blank'
  a.rel = 'noreferrer'
  document.body.appendChild(a)
  a.click()
  a.remove()
}
