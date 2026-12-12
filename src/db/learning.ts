import { db } from './db'
import { logActivity } from './activity'
import { createSnapshot } from './snapshots'
import {
  learningPlanFileSchema,
  SCHEMA_VERSION,
  type LearningPlan,
  type LearningPlanFile,
  type LearningSession,
  type Lesson,
  type LessonStatus,
  type Resource,
} from '@/domain/schemas'
import { nowIso, uid } from '@/lib/utils'
import { parseJsonText, validate, type Result } from '@/lib/validation'

export async function ensurePlan(projectId: string): Promise<LearningPlan> {
  return db.transaction('rw', db.learningPlans, async () => {
    const cur = await db.learningPlans.where('projectId').equals(projectId).first()
    if (cur) return cur
    const now = nowIso()
    const p: LearningPlan = { id: uid(), projectId, title: 'Learning plan', createdAt: now, updatedAt: now }
    await db.learningPlans.add(p)
    return p
  })
}

export interface LessonInput {
  title: string
  topics?: string[]
  resources?: Resource[]
  exercises?: string[]
  notes?: string
  confidence?: number | null
  estimatedMinutes?: number | null
  status?: LessonStatus
}

export async function addLesson(projectId: string, input: LessonInput): Promise<Lesson> {
  return db.transaction('rw', db.learningPlans, db.lessons, async () => {
    const plan = await ensurePlan(projectId)
    const siblings = await db.lessons.where('planId').equals(plan.id).toArray()
    const now = nowIso()
    const l: Lesson = {
      id: uid(), projectId, planId: plan.id, order: Math.max(-1, ...siblings.map((s) => s.order)) + 1,
      title: input.title.trim(), topics: input.topics ?? [], status: input.status ?? 'not_started', resources: input.resources ?? [],
      exercises: input.exercises ?? [], notes: input.notes, confidence: input.confidence ?? null,
      estimatedMinutes: input.estimatedMinutes ?? null, createdAt: now, updatedAt: now,
    }
    await db.lessons.add(l)
    return l
  })
}

export async function updateLesson(id: string, patch: Partial<Omit<Lesson, 'id' | 'projectId' | 'planId' | 'createdAt'>>): Promise<void> {
  const cur = await db.lessons.get(id)
  if (!cur) throw new Error('Lesson not found.')
  await db.lessons.put({ ...cur, ...patch, title: patch.title?.trim() || cur.title, updatedAt: nowIso() })
}

async function detachLessons(ids: string[]): Promise<void> {
  if (!ids.length) return
  const set = new Set(ids)
  await db.tasks.where('lessonId').anyOf(ids).modify({ lessonId: null })
  await db.notes.filter((n) => !!n.lessonId && set.has(n.lessonId)).modify({ lessonId: null })
  await db.learningSessions.where('lessonId').anyOf(ids).delete()
}

/** Deleting a lesson never deletes tasks; they just lose the link. */
export async function deleteLesson(id: string): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await detachLessons([id])
    await db.lessons.delete(id)
  })
}

export async function moveLesson(id: string, dir: -1 | 1): Promise<void> {
  await db.transaction('rw', db.lessons, async () => {
    const l = await db.lessons.get(id)
    if (!l) return
    const all = (await db.lessons.where('planId').equals(l.planId).toArray()).sort((a, b) => a.order - b.order)
    const i = all.findIndex((x) => x.id === id)
    const j = i + dir
    if (i < 0 || j < 0 || j >= all.length) return
    const copy = [...all]
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
    await db.lessons.bulkPut(copy.map((x, n) => ({ ...x, order: n })))
  })
}

/* ---------- sessions: study happens outside the app; sessions only record it ---------- */
export async function startSession(lessonId: string, goal?: string): Promise<LearningSession> {
  return db.transaction('rw', db.lessons, db.learningSessions, db.activity, async () => {
    const lesson = await db.lessons.get(lessonId)
    if (!lesson) throw new Error('Lesson not found.')
    const open = await db.learningSessions.where('lessonId').equals(lessonId).filter((s) => !s.endedAt).first()
    if (open) return open
    const s: LearningSession = { id: uid(), projectId: lesson.projectId, lessonId, startedAt: nowIso(), goal: goal?.trim() || undefined }
    await db.learningSessions.add(s)
    if (lesson.status !== 'in_progress') await db.lessons.put({ ...lesson, status: 'in_progress', updatedAt: nowIso() })
    await logActivity(lesson.projectId, 'lesson', lessonId, 'lesson.session_started', { title: lesson.title })
    return s
  })
}

export interface FinishInput {
  summary?: string
  confidence?: number | null
  outcome: 'complete' | 'needs_review' | 'in_progress'
}

/** Finishing a session never touches linked tasks. */
export async function finishSession(sessionId: string, input: FinishInput): Promise<void> {
  await db.transaction('rw', db.lessons, db.learningSessions, db.activity, async () => {
    const s = await db.learningSessions.get(sessionId)
    if (!s || s.endedAt) return
    await db.learningSessions.put({ ...s, endedAt: nowIso(), summary: input.summary?.trim() || undefined, confidenceAfter: input.confidence ?? null, outcome: input.outcome })
    const lesson = await db.lessons.get(s.lessonId)
    if (!lesson) return
    await db.lessons.put({
      ...lesson,
      status: input.outcome === 'complete' ? 'complete' : input.outcome === 'needs_review' ? 'needs_review' : 'in_progress',
      confidence: input.confidence ?? lesson.confidence ?? null,
      updatedAt: nowIso(),
    })
    await logActivity(lesson.projectId, 'lesson', lesson.id, 'lesson.session_finished', { title: lesson.title, outcome: input.outcome })
  })
}

/* ---------- import / export ---------- */
export function parseLearningJson(text: string): Result<LearningPlanFile> {
  const j = parseJsonText(text)
  return j.ok ? validate(learningPlanFileSchema, j.value) : j
}

export type LearningImportMode = 'merge' | 'replace'
export interface LearningPreview {
  lessons: { added: number; updated: number; removed: number }
  links: number
  warnings: string[]
}

interface Changes {
  plan: LearningPlan
  lessonsToPut: Lesson[]
  lessonIdsToDelete: string[]
  links: Array<{ taskId: string; lessonId: string }>
  preview: LearningPreview
}

async function computeChanges(projectId: string, file: LearningPlanFile, mode: LearningImportMode): Promise<Changes> {
  const now = nowIso()
  const existing = await db.learningPlans.where('projectId').equals(projectId).first()
  const plan: LearningPlan = existing ? { ...existing } : { id: uid(), projectId, title: file.plan.title, createdAt: now, updatedAt: now }
  if (mode === 'replace' || !existing) {
    plan.title = file.plan.title
    plan.description = file.plan.description
    plan.updatedAt = now
  }
  const curLessons = existing ? await db.lessons.where('planId').equals(existing.id).toArray() : []
  const byId = new Map(curLessons.map((l) => [l.id, l]))
  const taskIds = new Set((await db.tasks.where('projectId').equals(projectId).primaryKeys()) as string[])
  const foreign = new Set((await db.lessons.bulkGet(file.lessons.map((l) => l.id))).filter((l): l is Lesson => !!l && l.projectId !== projectId).map((l) => l.id))
  const c: Changes = { plan, lessonsToPut: [], lessonIdsToDelete: [], links: [], preview: { lessons: { added: 0, updated: 0, removed: 0 }, links: 0, warnings: [] } }
  if (foreign.size) c.preview.warnings.push(`${foreign.size} lesson ID(s) already belong to another project, so those lessons receive new IDs.`)

  let maxOrder = Math.max(-1, ...curLessons.map((l) => l.order))
  const kept = new Set<string>()
  file.lessons.forEach((fl, i) => {
    const cur = byId.get(fl.id)
    const id = cur ? cur.id : foreign.has(fl.id) ? uid() : fl.id
    kept.add(id)
    const plan_fields = {
      title: fl.title, topics: fl.topics, resources: fl.resources, exercises: fl.exercises,
      estimatedMinutes: fl.estimatedMinutes ?? cur?.estimatedMinutes ?? null,
      order: mode === 'replace' ? i : cur ? cur.order : ++maxOrder, updatedAt: now,
    }
    if (cur && mode === 'merge') c.lessonsToPut.push({ ...cur, ...plan_fields }) // status, notes and confidence are progress: keep them
    else {
      c.lessonsToPut.push({
        id, projectId, planId: plan.id, status: fl.status ?? 'not_started', notes: fl.notes, confidence: fl.confidence ?? null,
        createdAt: cur?.createdAt ?? now, ...plan_fields,
      })
    }
    c.preview.lessons[cur ? 'updated' : 'added']++
    for (const tid of fl.linkedTaskIds) {
      if (taskIds.has(tid)) c.links.push({ taskId: tid, lessonId: id })
      else if (c.preview.warnings.length < 20) c.preview.warnings.push(`Lesson "${fl.title}" links to task "${tid}", which does not exist in this project. The link was skipped.`)
    }
  })
  if (mode === 'replace') {
    c.lessonIdsToDelete = curLessons.filter((l) => !kept.has(l.id)).map((l) => l.id)
    c.preview.lessons.removed = c.lessonIdsToDelete.length
  }
  c.preview.links = c.links.length
  return c
}

export async function previewLearningImport(projectId: string, file: LearningPlanFile, mode: LearningImportMode): Promise<LearningPreview> {
  return (await computeChanges(projectId, file, mode)).preview
}

export async function applyLearningImport(projectId: string, file: LearningPlanFile, mode: LearningImportMode): Promise<LearningPreview> {
  return db.transaction('rw', db.tables, async () => {
    if (mode === 'replace') await createSnapshot(projectId, 'learning-replace')
    const c = await computeChanges(projectId, file, mode)
    await db.learningPlans.put(c.plan)
    await detachLessons(c.lessonIdsToDelete)
    if (c.lessonIdsToDelete.length) await db.lessons.bulkDelete(c.lessonIdsToDelete)
    await db.lessons.bulkPut(c.lessonsToPut)
    for (const l of c.links) await db.tasks.update(l.taskId, { lessonId: l.lessonId, updatedAt: nowIso() })
    return c.preview
  })
}

export async function exportLearningFile(projectId: string): Promise<LearningPlanFile> {
  const plan = await db.learningPlans.where('projectId').equals(projectId).first()
  const lessons = plan ? (await db.lessons.where('planId').equals(plan.id).toArray()).sort((a, b) => a.order - b.order) : []
  const tasks = await db.tasks.where('projectId').equals(projectId).toArray()
  return {
    schemaVersion: SCHEMA_VERSION,
    plan: { title: plan?.title ?? 'Learning plan', description: plan?.description },
    lessons: lessons.map((l) => ({
      id: l.id, title: l.title, topics: l.topics, status: l.status, resources: l.resources, exercises: l.exercises,
      notes: l.notes, confidence: l.confidence, estimatedMinutes: l.estimatedMinutes,
      linkedTaskIds: tasks.filter((t) => t.lessonId === l.id).map((t) => t.id),
    })),
  }
}
