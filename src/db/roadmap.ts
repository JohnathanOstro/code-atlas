import { db } from './db'
import { logActivity } from './activity'
import { createSnapshot } from './snapshots'
import { ROADMAP_TEMPLATES, templateToFile } from '@/content/roadmapTemplates'
import { sortByPriority } from '@/domain/helpers'
import { roadmapFileSchema, SCHEMA_VERSION, type Milestone, type Roadmap, type RoadmapFile, type Task, type TaskStatus } from '@/domain/schemas'
import { nowIso, parseCsv, slugify, uid } from '@/lib/utils'
import { parseJsonText, validate, type Result } from '@/lib/validation'

export async function ensureRoadmap(projectId: string): Promise<Roadmap> {
  return db.transaction('rw', db.roadmaps, async () => {
    const cur = await db.roadmaps.where('projectId').equals(projectId).first()
    if (cur) return cur
    const now = nowIso()
    const r: Roadmap = { id: uid(), projectId, title: 'Roadmap', createdAt: now, updatedAt: now }
    await db.roadmaps.add(r)
    return r
  })
}

/* ---------- milestones ---------- */
export async function addMilestone(projectId: string, input: { title: string; description?: string; targetDate?: string | null }): Promise<Milestone> {
  return db.transaction('rw', db.roadmaps, db.milestones, async () => {
    const roadmap = await ensureRoadmap(projectId)
    const siblings = await db.milestones.where('roadmapId').equals(roadmap.id).toArray()
    const now = nowIso()
    const m: Milestone = {
      id: uid(), projectId, roadmapId: roadmap.id, title: input.title.trim(), description: input.description || undefined,
      targetDate: input.targetDate || null, order: Math.max(-1, ...siblings.map((s) => s.order)) + 1, createdAt: now, updatedAt: now,
    }
    await db.milestones.add(m)
    return m
  })
}

export async function updateMilestone(id: string, patch: Partial<Pick<Milestone, 'title' | 'description' | 'targetDate'>>): Promise<void> {
  const cur = await db.milestones.get(id)
  if (!cur) throw new Error('Milestone not found.')
  await db.milestones.put({ ...cur, ...patch, title: patch.title?.trim() || cur.title, updatedAt: nowIso() })
}

async function clearMilestoneRefs(ids: string[]): Promise<void> {
  if (!ids.length) return
  const set = new Set(ids)
  await db.tasks.where('milestoneId').anyOf(ids).modify({ milestoneId: null })
  await db.notes.filter((n) => !!n.milestoneId && set.has(n.milestoneId)).modify({ milestoneId: null })
  await db.releases.filter((r) => !!r.milestoneId && set.has(r.milestoneId)).modify({ milestoneId: null })
}

/** Deleting a milestone keeps its tasks: they stay on the board, just unlinked from the roadmap. */
export async function deleteMilestone(id: string): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await clearMilestoneRefs([id])
    await db.milestones.delete(id)
  })
}

export async function moveMilestone(id: string, dir: -1 | 1): Promise<void> {
  await db.transaction('rw', db.milestones, async () => {
    const m = await db.milestones.get(id)
    if (!m) return
    const all = (await db.milestones.where('roadmapId').equals(m.roadmapId).toArray()).sort((a, b) => a.order - b.order)
    const i = all.findIndex((x) => x.id === id)
    const j = i + dir
    if (i < 0 || j < 0 || j >= all.length) return
    const copy = [...all]
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
    await db.milestones.bulkPut(copy.map((x, n) => ({ ...x, order: n })))
  })
}

/* ---------- parsing ---------- */
export function parseRoadmapJson(text: string): Result<RoadmapFile> {
  const j = parseJsonText(text)
  return j.ok ? validate(roadmapFileSchema, j.value) : j
}

export const ROADMAP_CSV_COLUMNS = [
  'milestone_id', 'milestone_title', 'milestone_description', 'milestone_target_date',
  'task_id', 'task_title', 'task_description', 'status', 'priority', 'due_date', 'tags',
]

const STATUS_WORDS: Record<string, TaskStatus> = { todo: 'todo', 'to do': 'todo', in_progress: 'in_progress', 'in progress': 'in_progress', completed: 'completed', done: 'completed' }

export function parseRoadmapCsv(text: string): Result<RoadmapFile> {
  const rows = parseCsv(text)
  if (rows.length < 2) return { ok: false, errors: ['The CSV needs a header row and at least one data row.'] }
  const header = rows[0].map((h) => h.trim().toLowerCase())
  if (!header.includes('milestone_title')) {
    return { ok: false, errors: [`Header row: missing the required column "milestone_title". Expected columns: ${ROADMAP_CSV_COLUMNS.join(', ')}.`] }
  }
  const col = (r: string[], name: string) => {
    const i = header.indexOf(name)
    return i >= 0 ? (r[i] ?? '').trim() : ''
  }
  const groups = new Map<string, { id: string; title: string; description?: string; targetDate?: string; tasks: Record<string, unknown>[] }>()
  rows.slice(1).forEach((r, n) => {
    const title = col(r, 'milestone_title')
    const id = col(r, 'milestone_id') || `ms-${slugify(title) || n + 1}`
    let g = groups.get(id)
    if (!g) {
      g = { id, title, description: col(r, 'milestone_description') || undefined, targetDate: col(r, 'milestone_target_date') || undefined, tasks: [] }
      groups.set(id, g)
    }
    const taskTitle = col(r, 'task_title')
    if (!taskTitle) return
    const status = col(r, 'status').toLowerCase()
    g.tasks.push({
      id: col(r, 'task_id') || uid(),
      title: taskTitle,
      description: col(r, 'task_description') || undefined,
      status: status ? (STATUS_WORDS[status] ?? status) : undefined,
      priority: col(r, 'priority').toLowerCase() || undefined,
      dueDate: col(r, 'due_date') || undefined,
      tags: col(r, 'tags') ? col(r, 'tags').split(/[|;]/).map((s) => s.trim()).filter(Boolean) : undefined,
    })
  })
  return validate(roadmapFileSchema, { schemaVersion: SCHEMA_VERSION, roadmap: { title: 'Imported roadmap' }, milestones: [...groups.values()] })
}

export const parseRoadmapText = (filename: string, text: string): Result<RoadmapFile> =>
  filename.toLowerCase().endsWith('.csv') ? parseRoadmapCsv(text) : parseRoadmapJson(text)

/* ---------- import planning ---------- */
export type RoadmapImportMode = 'merge' | 'replace'

export interface RoadmapPreview {
  milestones: { added: number; updated: number; removed: number }
  tasks: { added: number; updated: number; removed: number }
  warnings: string[]
}

interface Changes {
  roadmap: Roadmap
  milestonesToPut: Milestone[]
  milestoneIdsToDelete: string[]
  tasksToPut: Task[]
  tasksToTrash: Task[]
  createdTaskIds: string[]
  statusChanges: Array<{ id: string; from: TaskStatus; to: TaskStatus }>
  preview: RoadmapPreview
}

async function computeChanges(projectId: string, file: RoadmapFile, mode: RoadmapImportMode): Promise<Changes> {
  const now = nowIso()
  const existing = await db.roadmaps.where('projectId').equals(projectId).first()
  const roadmap: Roadmap = existing ? { ...existing } : { id: uid(), projectId, title: file.roadmap.title, createdAt: now, updatedAt: now }
  if (mode === 'replace' || !existing) {
    roadmap.title = file.roadmap.title
    roadmap.description = file.roadmap.description
    roadmap.updatedAt = now
  }
  const curMs = existing ? await db.milestones.where('roadmapId').equals(existing.id).toArray() : []
  const curTasks = await db.tasks.where('projectId').equals(projectId).toArray()
  const msById = new Map(curMs.map((m) => [m.id, m]))
  const taskById = new Map(curTasks.map((t) => [t.id, t]))
  const fileTaskIds = file.milestones.flatMap((m) => m.tasks.map((t) => t.id))
  const foreignT = new Set((await db.tasks.bulkGet(fileTaskIds)).filter((t): t is Task => !!t && t.projectId !== projectId).map((t) => t.id))
  const foreignM = new Set((await db.milestones.bulkGet(file.milestones.map((m) => m.id))).filter((m): m is Milestone => !!m && m.projectId !== projectId).map((m) => m.id))

  const c: Changes = {
    roadmap, milestonesToPut: [], milestoneIdsToDelete: [], tasksToPut: [], tasksToTrash: [], createdTaskIds: [], statusChanges: [],
    preview: { milestones: { added: 0, updated: 0, removed: 0 }, tasks: { added: 0, updated: 0, removed: 0 }, warnings: [] },
  }
  if (foreignT.size) c.preview.warnings.push(`${foreignT.size} task ID(s) already belong to another project, so those tasks receive new IDs.`)
  if (foreignM.size) c.preview.warnings.push(`${foreignM.size} milestone ID(s) already belong to another project, so those milestones receive new IDs.`)

  let maxOrder = Math.max(-1, ...curMs.map((m) => m.order))
  let maxTaskOrder = Math.max(0, ...curTasks.map((t) => t.order))
  const keptMs = new Set<string>()
  const keptTasks = new Set<string>()

  file.milestones.forEach((fm, i) => {
    const cur = msById.get(fm.id)
    const id = cur ? cur.id : foreignM.has(fm.id) ? uid() : fm.id
    keptMs.add(id)
    c.milestonesToPut.push({
      ...(cur ?? { id, projectId, roadmapId: roadmap.id, createdAt: now }),
      id,
      title: fm.title,
      description: fm.description,
      targetDate: fm.targetDate ?? null,
      order: mode === 'replace' ? i : cur ? cur.order : ++maxOrder,
      updatedAt: now,
    } as Milestone)
    c.preview.milestones[cur ? 'updated' : 'added']++

    for (const ft of fm.tasks) {
      const t = taskById.get(ft.id)
      if (t) {
        keptTasks.add(t.id)
        const next: Task = {
          ...t,
          title: ft.title,
          description: ft.description ?? t.description,
          priority: ft.priority ?? t.priority,
          dueDate: ft.dueDate === undefined ? t.dueDate : ft.dueDate,
          tags: ft.tags ?? t.tags,
          milestoneId: id,
          updatedAt: now,
        }
        if (mode === 'replace') {
          // Replace takes progress from the file; Merge never touches status, notes or completion dates.
          next.status = ft.status ?? 'todo'
          next.completedAt = next.status === 'completed' ? (t.completedAt ?? now) : null
          next.blocked = next.status === 'completed' ? false : (ft.blocked ?? false)
          next.blockedReason = next.blocked ? ft.blockedReason : undefined
          next.note = ft.note ?? t.note
          if (next.status !== t.status) c.statusChanges.push({ id: t.id, from: t.status, to: next.status })
        }
        c.tasksToPut.push(next)
        c.preview.tasks.updated++
      } else {
        const tid = foreignT.has(ft.id) ? uid() : ft.id
        const status = ft.status ?? 'todo'
        c.tasksToPut.push({
          id: tid, projectId, title: ft.title, description: ft.description, status, priority: ft.priority ?? 'normal',
          dueDate: ft.dueDate ?? null, createdAt: now, updatedAt: now, completedAt: status === 'completed' ? now : null,
          tags: ft.tags ?? [], blocked: status === 'completed' ? false : (ft.blocked ?? false),
          blockedReason: ft.blocked && status !== 'completed' ? ft.blockedReason : undefined,
          milestoneId: id, note: ft.note, links: [], order: ++maxTaskOrder,
        })
        c.createdTaskIds.push(tid)
        c.preview.tasks.added++
      }
    }
  })

  if (mode === 'replace') {
    c.milestoneIdsToDelete = curMs.filter((m) => !keptMs.has(m.id)).map((m) => m.id)
    const old = new Set(curMs.map((m) => m.id))
    c.tasksToTrash = curTasks.filter((t) => t.milestoneId && old.has(t.milestoneId) && !keptTasks.has(t.id))
    c.preview.milestones.removed = c.milestoneIdsToDelete.length
    c.preview.tasks.removed = c.tasksToTrash.length
  }
  return c
}

export async function previewRoadmapImport(projectId: string, file: RoadmapFile, mode: RoadmapImportMode): Promise<RoadmapPreview> {
  return (await computeChanges(projectId, file, mode)).preview
}

/** Atomic: a snapshot is taken first for Replace, and any failure rolls everything back. */
export async function applyRoadmapImport(projectId: string, file: RoadmapFile, mode: RoadmapImportMode): Promise<RoadmapPreview> {
  return db.transaction('rw', db.tables, async () => {
    if (mode === 'replace') await createSnapshot(projectId, 'roadmap-replace')
    const c = await computeChanges(projectId, file, mode)
    const now = nowIso()
    await db.roadmaps.put(c.roadmap)
    await clearMilestoneRefs(c.milestoneIdsToDelete)
    if (c.milestoneIdsToDelete.length) await db.milestones.bulkDelete(c.milestoneIdsToDelete)
    if (c.tasksToTrash.length) {
      await db.trash.bulkAdd(c.tasksToTrash.map((t) => ({ id: uid(), kind: 'task' as const, projectId, entityId: t.id, title: t.title, deletedAt: now, payload: t })))
      await db.tasks.bulkDelete(c.tasksToTrash.map((t) => t.id))
    }
    await db.milestones.bulkPut(c.milestonesToPut)
    await db.tasks.bulkPut(c.tasksToPut)
    const titleOf = new Map(c.tasksToPut.map((t) => [t.id, t.title]))
    for (const id of c.createdTaskIds) await logActivity(projectId, 'task', id, 'task.created', { title: titleOf.get(id), source: 'roadmap-import' })
    for (const s of c.statusChanges) await logActivity(projectId, 'task', s.id, 'task.status_changed', { title: titleOf.get(s.id), from: s.from, to: s.to, source: 'roadmap-import' })
    return c.preview
  })
}

export async function applyRoadmapTemplate(projectId: string, templateId: string): Promise<void> {
  const tpl = ROADMAP_TEMPLATES.find((t) => t.id === templateId)
  if (!tpl) throw new Error('Template not found.')
  await applyRoadmapImport(projectId, templateToFile(tpl), 'merge')
}

export async function exportRoadmapFile(projectId: string): Promise<RoadmapFile> {
  const roadmap = await db.roadmaps.where('projectId').equals(projectId).first()
  const ms = roadmap ? (await db.milestones.where('roadmapId').equals(roadmap.id).toArray()).sort((a, b) => a.order - b.order) : []
  const tasks = await db.tasks.where('projectId').equals(projectId).toArray()
  return {
    schemaVersion: SCHEMA_VERSION,
    roadmap: { title: roadmap?.title ?? 'Roadmap', description: roadmap?.description },
    milestones: ms.map((m) => ({
      id: m.id, title: m.title, description: m.description, targetDate: m.targetDate,
      tasks: sortByPriority(tasks.filter((t) => t.milestoneId === m.id)).map((t) => ({
        id: t.id, title: t.title, description: t.description, status: t.status, priority: t.priority, dueDate: t.dueDate,
        tags: t.tags, note: t.note, blocked: t.blocked || undefined, blockedReason: t.blockedReason,
      })),
    })),
  }
}
