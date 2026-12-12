import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db/db'
import { createTask, placeTask, updateTask } from '@/db/tasks'
import { sortByPriority } from '@/domain/helpers'
import { makeProject, resetDb } from '@/test/helpers'

beforeEach(resetDb)

const types = async (id: string) => (await db.activity.where('entityId').equals(id).toArray()).map((e) => e.type)

describe('tasks', () => {
  it('creates a task in To do with Low priority, no due date and no tags', async () => {
    const p = await makeProject()
    const t = await createTask(p.id, { title: '  Write parser  ' })
    expect(t).toMatchObject({ title: 'Write parser', status: 'todo', priority: 'low', tags: [], blocked: false })
    expect(t.dueDate ?? null).toBeNull()
    expect(await types(t.id)).toContain('task.created')
  })

  it('sets the completion date on completion and clears it on reopen, keeping the completion event', async () => {
    const p = await makeProject()
    const t = await createTask(p.id, { title: 'Ship it' })
    const done = await updateTask(t.id, { status: 'completed' })
    expect(done.completedAt).toMatch(/Z$/)
    const reopened = await updateTask(t.id, { status: 'in_progress' })
    expect(reopened.completedAt).toBeNull()
    const events = await types(t.id)
    expect(events).toEqual(expect.arrayContaining(['task.status_changed', 'task.completed', 'task.reopened']))
  })

  it('completion removes the blocked state but keeps the block history', async () => {
    const p = await makeProject()
    const t = await createTask(p.id, { title: 'Wait for API' })
    await updateTask(t.id, { blocked: true, blockedReason: 'No key yet' })
    const done = await updateTask(t.id, { status: 'completed' })
    expect(done.blocked).toBe(false)
    const events = await types(t.id)
    expect(events).toEqual(expect.arrayContaining(['task.blocked', 'task.unblocked', 'task.completed']))
  })

  it('records priority changes and keeps columns sorted by priority with manual order inside a priority', async () => {
    const p = await makeProject()
    const low = await createTask(p.id, { title: 'low' })
    const crit = await createTask(p.id, { title: 'crit', priority: 'critical' })
    const a = await createTask(p.id, { title: 'a', priority: 'high' })
    const b = await createTask(p.id, { title: 'b', priority: 'high' })
    await updateTask(low.id, { priority: 'normal' })
    expect(await types(low.id)).toContain('task.priority_changed')
    await placeTask(b.id, 'todo', a.id) // move b above a (same priority)
    const sorted = sortByPriority(await db.tasks.where('projectId').equals(p.id).toArray()).map((t) => t.title)
    expect(sorted).toEqual(['crit', 'b', 'a', 'low'])
    expect(crit.priority).toBe('critical')
  })

  it('moves a task between columns through placeTask', async () => {
    const p = await makeProject()
    const t = await createTask(p.id, { title: 'Drag me' })
    await placeTask(t.id, 'completed')
    expect((await db.tasks.get(t.id))?.status).toBe('completed')
    await placeTask(t.id, 'todo')
    expect((await db.tasks.get(t.id))?.completedAt).toBeNull()
  })
})
