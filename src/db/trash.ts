import { db, type TrashItem } from './db'
import { deleteProjectRows, exportProjectBundle, insertBundle } from './bundle'
import { createSnapshot } from './snapshots'
import { nowIso, uid } from '@/lib/utils'
import { projectBundleSchema, type Note, type Task } from '@/domain/schemas'

/** Deleting never destroys data directly: records move to Trash first and can be restored. */
export async function trashTask(taskId: string): Promise<string> {
  return db.transaction('rw', db.tasks, db.trash, async () => {
    const t = await db.tasks.get(taskId)
    if (!t) throw new Error('Task not found.')
    const item: TrashItem = { id: uid(), kind: 'task', projectId: t.projectId, entityId: t.id, title: t.title, deletedAt: nowIso(), payload: t }
    await db.trash.add(item)
    await db.tasks.delete(taskId)
    return item.id
  })
}

export async function trashNote(noteId: string): Promise<string> {
  return db.transaction('rw', db.notes, db.trash, async () => {
    const n = await db.notes.get(noteId)
    if (!n) throw new Error('Note not found.')
    const item: TrashItem = { id: uid(), kind: 'note', projectId: n.projectId, entityId: n.id, title: n.title, deletedAt: nowIso(), payload: n }
    await db.trash.add(item)
    await db.notes.delete(noteId)
    return item.id
  })
}

export async function trashProject(projectId: string): Promise<string> {
  return db.transaction('rw', db.tables, async () => {
    const bundle = await exportProjectBundle(projectId)
    const item: TrashItem = { id: uid(), kind: 'project', projectId, entityId: projectId, title: bundle.project.name, deletedAt: nowIso(), payload: bundle }
    await db.trash.add(item)
    await deleteProjectRows(projectId)
    return item.id
  })
}

export async function restoreFromTrash(itemId: string): Promise<TrashItem> {
  return db.transaction('rw', db.tables, async () => {
    const item = await db.trash.get(itemId)
    if (!item) throw new Error('This item is no longer in Trash.')
    if (item.kind === 'project') {
      const bundle = projectBundleSchema.parse(item.payload)
      if (await db.projects.get(bundle.project.id)) throw new Error('A project with this ID already exists.')
      await insertBundle(bundle)
    } else {
      if (!(await db.projects.get(item.projectId))) throw new Error('Restore the project from Trash first.')
      if (item.kind === 'task') {
        const t = item.payload as Task
        const [ms, ls, rl] = await Promise.all([
          t.milestoneId ? db.milestones.get(t.milestoneId) : undefined,
          t.lessonId ? db.lessons.get(t.lessonId) : undefined,
          t.releaseId ? db.releases.get(t.releaseId) : undefined,
        ])
        await db.tasks.put({ ...t, milestoneId: ms ? t.milestoneId : null, lessonId: ls ? t.lessonId : null, releaseId: rl ? t.releaseId : null })
      } else {
        const n = item.payload as Note
        await db.notes.put({
          ...n,
          taskId: n.taskId && (await db.tasks.get(n.taskId)) ? n.taskId : null,
          lessonId: n.lessonId && (await db.lessons.get(n.lessonId)) ? n.lessonId : null,
          milestoneId: n.milestoneId && (await db.milestones.get(n.milestoneId)) ? n.milestoneId : null,
          releaseId: n.releaseId && (await db.releases.get(n.releaseId)) ? n.releaseId : null,
        })
      }
    }
    await db.trash.delete(itemId)
    return item
  })
}

/** Permanent deletion. A project is snapshotted first so its data stays recoverable from Settings. */
export async function purgeFromTrash(itemId: string): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    const item = await db.trash.get(itemId)
    if (!item) return
    if (item.kind === 'project') {
      const bundle = projectBundleSchema.parse(item.payload)
      await createSnapshot(item.projectId, 'permanent-delete', bundle)
      await db.trash.where('projectId').equals(item.projectId).delete()
    }
    await db.trash.delete(itemId)
  })
}

export const listTrash = async (): Promise<TrashItem[]> =>
  (await db.trash.toArray()).sort((a, b) => b.deletedAt.localeCompare(a.deletedAt))
