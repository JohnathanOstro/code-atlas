import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db/db'
import { createNote } from '@/db/notes'
import { addMilestone } from '@/db/roadmap'
import { createTask } from '@/db/tasks'
import { purgeFromTrash, restoreFromTrash, trashNote, trashProject, trashTask } from '@/db/trash'
import { taskStats } from '@/domain/helpers'
import { makeProject, resetDb } from '@/test/helpers'

beforeEach(resetDb)

describe('trash', () => {
  it('moves tasks to Trash, excludes them from progress and restores them', async () => {
    const p = await makeProject()
    const t = await createTask(p.id, { title: 'Oops', status: 'completed' })
    const trashId = await trashTask(t.id)
    expect(await db.tasks.get(t.id)).toBeUndefined()
    expect(taskStats(await db.tasks.where('projectId').equals(p.id).toArray()).total).toBe(0)
    await restoreFromTrash(trashId)
    expect((await db.tasks.get(t.id))?.title).toBe('Oops')
    expect(await db.trash.count()).toBe(0)
  })

  it('moves notes to Trash and only deletes permanently from Trash', async () => {
    const p = await makeProject()
    const n = await createNote(p.id, { title: 'Decision', body: 'Use Dexie' })
    const id = await trashNote(n.id)
    expect(await db.notes.count()).toBe(0)
    await purgeFromTrash(id)
    expect(await db.trash.count()).toBe(0)
    expect(await db.notes.count()).toBe(0)
  })

  it('trashes a whole project, restores it with its data, and snapshots before permanent deletion', async () => {
    const p = await makeProject('Doomed')
    const ms = await addMilestone(p.id, { title: 'M1' })
    await createTask(p.id, { title: 'T1', milestoneId: ms.id })
    const id = await trashProject(p.id)
    expect(await db.projects.count()).toBe(0)
    expect(await db.tasks.count()).toBe(0)
    await restoreFromTrash(id)
    expect(await db.tasks.count()).toBe(1)
    expect((await db.tasks.toArray())[0].milestoneId).toBe(ms.id)

    const again = await trashProject(p.id)
    await purgeFromTrash(again)
    expect(await db.trash.count()).toBe(0)
    const snaps = await db.snapshots.toArray()
    expect(snaps).toHaveLength(1)
    expect(snaps[0]).toMatchObject({ reason: 'permanent-delete', projectName: 'Doomed' })
  })

  it('refuses to restore a task whose project is still in Trash', async () => {
    const p = await makeProject()
    const t = await createTask(p.id, { title: 'Child' })
    const taskTrash = await trashTask(t.id)
    await trashProject(p.id)
    await expect(restoreFromTrash(taskTrash)).rejects.toThrow(/project/i)
  })
})
