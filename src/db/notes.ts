import { db } from './db'
import { nowIso, uid } from '@/lib/utils'
import type { Note, NoteType } from '@/domain/schemas'

export interface NoteInput {
  title: string
  body: string
  type?: NoteType
  tags?: string[]
  links?: string[]
  taskId?: string | null
  lessonId?: string | null
  milestoneId?: string | null
  releaseId?: string | null
}

export async function createNote(projectId: string, input: NoteInput): Promise<Note> {
  const now = nowIso()
  const note: Note = {
    type: 'general', tags: [], links: [], ...input, title: input.title.trim(), id: uid(), projectId, createdAt: now, updatedAt: now,
  }
  await db.notes.add(note)
  return note
}

export async function updateNote(id: string, patch: Partial<Omit<Note, 'id' | 'projectId' | 'createdAt'>>): Promise<void> {
  const cur = await db.notes.get(id)
  if (!cur) return
  await db.notes.put({ ...cur, ...patch, updatedAt: nowIso() })
}
