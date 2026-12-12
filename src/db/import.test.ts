import { beforeEach, describe, expect, it, vi } from 'vitest'
import { db } from '@/db/db'
import { buildBackupFile, exportProjectBundle, findBrokenRelations } from '@/db/bundle'
import { applyBackup, parseBackup } from '@/db/importer'
import { addLesson, applyLearningImport, finishSession, parseLearningJson, startSession } from '@/db/learning'
import { addMilestone, applyRoadmapImport, parseRoadmapCsv, parseRoadmapJson } from '@/db/roadmap'
import { createTask, updateTask } from '@/db/tasks'
import { createNote } from '@/db/notes'
import { createRelease } from '@/db/releases'
import type { RoadmapFile } from '@/domain/schemas'
import { makeProject, resetDb } from '@/test/helpers'

beforeEach(resetDb)

const roadmap = (over: Partial<RoadmapFile['milestones'][number]['tasks'][number]> = {}): RoadmapFile => ({
  schemaVersion: 1,
  roadmap: { title: 'Plan' },
  milestones: [{ id: 'ms-1', title: 'Setup', targetDate: '2026-03-31', tasks: [{ id: 'task-a', title: 'Create repo', priority: 'high', ...over }, { id: 'task-b', title: 'Add CI' }] }],
})

async function snapshotOfData() {
  return JSON.stringify(await Promise.all(db.tables.filter((t) => t.name !== 'meta').map((t) => t.toArray())))
}

describe('roadmap import', () => {
  it('Merge preserves status, notes, history and completion dates and treats new IDs as new tasks', async () => {
    const p = await makeProject()
    await applyRoadmapImport(p.id, roadmap(), 'merge')
    await updateTask('task-a', { status: 'completed', note: 'done on Friday' })
    const before = await db.tasks.get('task-a')

    const second = roadmap({ title: 'Create the repository' })
    second.milestones[0].tasks.push({ id: 'task-new', title: 'Add CI' }) // same title as task-b, but a new ID
    const preview = await applyRoadmapImport(p.id, second, 'merge')

    const a = await db.tasks.get('task-a')
    expect(a?.title).toBe('Create the repository')
    expect(a).toMatchObject({ status: 'completed', note: 'done on Friday', completedAt: before?.completedAt })
    expect((await db.activity.where('entityId').equals('task-a').toArray()).map((e) => e.type)).toContain('task.completed')
    expect(await db.tasks.where('projectId').equals(p.id).count()).toBe(3)
    expect(preview.tasks).toMatchObject({ added: 1, updated: 2 })
    expect(await db.snapshots.count()).toBe(0)
  })

  it('Replace takes a snapshot first and moves removed roadmap tasks to Trash', async () => {
    const p = await makeProject()
    await applyRoadmapImport(p.id, roadmap(), 'merge')
    const replacement: RoadmapFile = { schemaVersion: 1, roadmap: { title: 'New plan' }, milestones: [{ id: 'ms-2', title: 'Fresh', tasks: [{ id: 'task-z', title: 'Only task' }] }] }
    await applyRoadmapImport(p.id, replacement, 'replace')
    expect((await db.milestones.toArray()).map((m) => m.id)).toEqual(['ms-2'])
    expect((await db.tasks.toArray()).map((t) => t.id)).toEqual(['task-z'])
    expect(await db.trash.where('kind').equals('task').count()).toBe(2)
    const snaps = await db.snapshots.toArray()
    expect(snaps).toHaveLength(1)
    expect(snaps[0].reason).toBe('roadmap-replace')
    expect(snaps[0].bundle.tasks).toHaveLength(2)
  })

  it('invalid JSON names the failing field and leaves existing data unchanged', async () => {
    const p = await makeProject()
    await applyRoadmapImport(p.id, roadmap(), 'merge')
    const before = await snapshotOfData()
    const bad = parseRoadmapJson(JSON.stringify({ schemaVersion: 1, roadmap: { title: 'x' }, milestones: [{ id: 'm', title: 'M', tasks: [{ id: 't', title: 'T', dueDate: '31/12/2026', priority: 'urgent' }] }] }))
    expect(bad.ok).toBe(false)
    if (!bad.ok) {
      expect(bad.errors.join('\n')).toMatch(/milestones\[0\] \("M"\)\.tasks\[0\] \("T"\)\.dueDate/)
      expect(bad.errors.join('\n')).toMatch(/YYYY-MM-DD/)
      expect(bad.errors.join('\n')).toMatch(/priority/)
    }
    expect(parseRoadmapJson('{ not json').ok).toBe(false)
    expect(parseRoadmapJson(JSON.stringify({ ...roadmap(), schemaVersion: 2 })).ok).toBe(false)
    expect(await snapshotOfData()).toBe(before)
  })

  it('a failed write rolls everything back, including the snapshot', async () => {
    const p = await makeProject()
    await applyRoadmapImport(p.id, roadmap(), 'merge')
    const before = await snapshotOfData()
    const spy = vi.spyOn(db.tasks, 'bulkPut').mockRejectedValueOnce(new Error('disk full'))
    await expect(applyRoadmapImport(p.id, roadmap({ title: 'Changed' }), 'replace')).rejects.toThrow('disk full')
    spy.mockRestore()
    expect(await snapshotOfData()).toBe(before)
  })

  it('parses CSV into the same structure', () => {
    const csv = 'milestone_id,milestone_title,task_id,task_title,status,priority,due_date,tags\nms-1,Setup,t1,"Create, init repo",in progress,high,2026-03-01,a|b\nms-1,Setup,t2,Add CI,,,,\n'
    const r = parseRoadmapCsv(csv)
    expect(r.ok).toBe(true)
    if (r.ok) {
      expect(r.value.milestones).toHaveLength(1)
      expect(r.value.milestones[0].tasks[0]).toMatchObject({ id: 't1', title: 'Create, init repo', status: 'in_progress', tags: ['a', 'b'] })
    }
    expect(parseRoadmapCsv('a,b\n1,2').ok).toBe(false)
  })
})

describe('learning plan import', () => {
  const plan = (title = 'Bits') => ({ schemaVersion: 1, plan: { title: 'P' }, lessons: [{ id: 'l1', title, topics: ['x'], linkedTaskIds: [] }, { id: 'l2', title: 'Second' }] })

  it('invalid files never change existing data', async () => {
    const p = await makeProject()
    await addLesson(p.id, { title: 'Existing' })
    const before = await snapshotOfData()
    const bad = parseLearningJson(JSON.stringify({ schemaVersion: 1, plan: { title: 'P' }, lessons: [{ id: 'l1', title: '', confidence: 9 }] }))
    expect(bad.ok).toBe(false)
    if (!bad.ok) expect(bad.errors.join('\n')).toMatch(/lessons\[0\]/)
    expect(await snapshotOfData()).toBe(before)
  })

  it('Merge keeps status, notes, confidence and sessions; Replace snapshots first', async () => {
    const p = await makeProject()
    const ok = parseLearningJson(JSON.stringify(plan()))
    if (!ok.ok) throw new Error('fixture invalid')
    await applyLearningImport(p.id, ok.value, 'merge')
    const s = await startSession('l1', 'read')
    await finishSession(s.id, { summary: 'good', confidence: 4, outcome: 'complete' })
    const t = await createTask(p.id, { title: 'linked' })
    await updateTask(t.id, { lessonId: 'l1' })

    const renamed = parseLearningJson(JSON.stringify(plan('Bits and bytes')))
    if (!renamed.ok) throw new Error('fixture invalid')
    await applyLearningImport(p.id, renamed.value, 'merge')
    expect(await db.lessons.get('l1')).toMatchObject({ title: 'Bits and bytes', status: 'complete', confidence: 4 })
    expect(await db.learningSessions.count()).toBe(1)
    expect((await db.tasks.get(t.id))?.status).toBe('todo') // lesson completion never completes tasks

    const only = parseLearningJson(JSON.stringify({ schemaVersion: 1, plan: { title: 'P' }, lessons: [{ id: 'l9', title: 'Only' }] }))
    if (!only.ok) throw new Error('fixture invalid')
    await applyLearningImport(p.id, only.value, 'replace')
    expect((await db.lessons.toArray()).map((l) => l.id)).toEqual(['l9'])
    expect((await db.tasks.get(t.id))?.lessonId).toBeNull()
    expect((await db.snapshots.toArray()).filter((x) => x.reason === 'learning-replace').length).toBe(1)
  })
})

async function buildRichProject() {
  const p = await makeProject('Rich')
  const ms = await addMilestone(p.id, { title: 'M1', targetDate: '2026-04-01' })
  const lesson = await addLesson(p.id, { title: 'L1' })
  const rel = await createRelease(p.id, { version: '0.1.0', plannedDate: '2026-05-01' })
  const task = await createTask(p.id, { title: 'T1', milestoneId: ms.id, dueDate: '2026-03-01' })
  await updateTask(task.id, { lessonId: lesson.id, releaseId: rel.id })
  await createNote(p.id, { title: 'N', body: 'b', taskId: task.id, milestoneId: ms.id, releaseId: rel.id, lessonId: lesson.id })
  return { p, ms, lesson, rel, task }
}

describe('project and backup import', () => {
  it('exports a project and re-imports it as a copy without broken relationships', async () => {
    const { p } = await buildRichProject()
    const file = await buildBackupFile('project', [p.id])
    const parsed = parseBackup(JSON.stringify(file))
    expect(parsed.ok).toBe(true)
    if (!parsed.ok) return
    const { projectIds } = await applyBackup(parsed.value, 'copy')
    const [copyId] = projectIds
    expect(copyId).not.toBe(p.id)
    const copy = await exportProjectBundle(copyId)
    const orig = await exportProjectBundle(p.id)
    expect(copy.project.name).toBe('Rich (copy)')
    expect(findBrokenRelations(copy)).toEqual([])
    expect(copy.tasks).toHaveLength(1)
    const ids = new Set([...orig.tasks, ...orig.milestones, ...orig.notes, ...orig.releases, ...orig.lessons].map((r) => r.id))
    for (const r of [...copy.tasks, ...copy.milestones, ...copy.notes, ...copy.releases, ...copy.lessons]) expect(ids.has(r.id)).toBe(false)
    expect(copy.tasks[0].milestoneId).toBe(copy.milestones[0].id)
    expect(copy.notes[0].taskId).toBe(copy.tasks[0].id)
    expect(copy.tasks[0].dueDate).toBe('2026-03-01') // date-only values are never converted
    expect(await db.tasks.count()).toBe(2)
  })

  it('Merge preserves local progress while Replace restores the file after a snapshot', async () => {
    const { p, task } = await buildRichProject()
    const file = await buildBackupFile('project', [p.id])
    await updateTask(task.id, { status: 'completed' })
    await updateTask(task.id, { title: 'Local title edit' })

    await applyBackup(file, 'merge')
    expect(await db.tasks.get(task.id)).toMatchObject({ status: 'completed', title: 'T1' }) // plan field refreshed, progress kept
    expect(await db.tasks.count()).toBe(1)

    await applyBackup(file, 'replace')
    expect((await db.tasks.get(task.id))?.status).toBe('todo')
    const snaps = await db.snapshots.toArray()
    expect(snaps).toHaveLength(1)
    expect(snaps[0].bundle.tasks[0].status).toBe('completed')
  })

  it('cancels Replace when the snapshot cannot be created and leaves data untouched', async () => {
    const { p, task } = await buildRichProject()
    const file = await buildBackupFile('project', [p.id])
    await updateTask(task.id, { status: 'completed' })
    const before = await snapshotOfData()
    const spy = vi.spyOn(db.snapshots, 'add').mockRejectedValueOnce(new Error('quota exceeded'))
    await expect(applyBackup(file, 'replace')).rejects.toThrow('quota exceeded')
    spy.mockRestore()
    expect(await snapshotOfData()).toBe(before)
  })

  it('rejects files with broken relationships and wrong versions', async () => {
    const { p } = await buildRichProject()
    const file = await buildBackupFile('backup')
    const broken = structuredClone(file)
    broken.projects[0].tasks[0].milestoneId = 'does-not-exist'
    const r = parseBackup(JSON.stringify(broken))
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.errors[0]).toMatch(/milestoneId.*does-not-exist/)
    expect(parseBackup(JSON.stringify({ ...file, schemaVersion: 99 })).ok).toBe(false)
    expect(parseBackup(JSON.stringify({ ...file, app: 'other' })).ok).toBe(false)
    expect(await db.projects.count()).toBe(1)
    expect(p.id).toBeTruthy()
  })

  it('bounds snapshots to the latest ten per project', async () => {
    const { createSnapshot } = await import('@/db/snapshots')
    const p = await makeProject()
    for (let i = 0; i < 13; i++) await createSnapshot(p.id, 'manual')
    expect(await db.snapshots.where('projectId').equals(p.id).count()).toBe(10)
  })
})
