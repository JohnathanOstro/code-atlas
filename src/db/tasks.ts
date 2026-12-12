import { db } from './db'
import { logActivity } from './activity'
import { PRIORITY_RANK, type Priority, type Task, type TaskStatus } from '@/domain/schemas'
import { sortByPriority } from '@/domain/helpers'
import { arrayMove, nowIso, uid } from '@/lib/utils'

export type NewTaskInput = Partial<Omit<Task, 'id' | 'projectId' | 'createdAt' | 'updatedAt'>> & { title: string }
export type TaskPatch = Partial<Omit<Task, 'id' | 'projectId' | 'createdAt'>>

/** `Add task` creates a To do task with Low priority, no due date and no tags. */
export async function createTask(projectId: string, input: NewTaskInput): Promise<Task> {
  return db.transaction('rw', db.tasks, db.activity, async () => {
    const siblings = await db.tasks.where('projectId').equals(projectId).toArray()
    const now = nowIso()
    const status = input.status ?? 'todo'
    const task: Task = {
      priority: 'low',
      tags: [],
      links: [],
      ...input,
      status,
      blocked: status === 'completed' ? false : (input.blocked ?? false),
      id: uid(),
      projectId,
      title: input.title.trim(),
      createdAt: now,
      updatedAt: now,
      completedAt: status === 'completed' ? now : null,
      order: Math.max(0, ...siblings.map((t) => t.order)) + 1,
    }
    await db.tasks.add(task)
    await logActivity(projectId, 'task', task.id, 'task.created', { title: task.title })
    return task
  })
}

/**
 * The single place where task rules live: completion dates, reopening, blocked state and activity events.
 * Every view (Kanban, Roadmap, Learning, Releases) edits the same record through this function.
 */
export async function updateTask(id: string, patch: TaskPatch): Promise<Task> {
  return db.transaction('rw', db.tasks, db.activity, async () => {
    const cur = await db.tasks.get(id)
    if (!cur) throw new Error('Task not found.')
    const now = nowIso()
    const next: Task = { ...cur, ...patch, id: cur.id, projectId: cur.projectId, createdAt: cur.createdAt, updatedAt: now }
    if (patch.title !== undefined) next.title = patch.title.trim() || cur.title
    const log = (type: string, data?: Record<string, unknown>) => logActivity(cur.projectId, 'task', id, type, { title: next.title, ...data })

    if (next.status !== cur.status) {
      await log('task.status_changed', { from: cur.status, to: next.status })
      if (next.status === 'completed') {
        next.completedAt = now
        if (cur.blocked) await log('task.unblocked', { auto: true, reason: 'completed' })
        next.blocked = false
        next.blockedReason = undefined
        await log('task.completed')
      } else if (cur.status === 'completed') {
        next.completedAt = null // active completion date cleared; the completion event stays in history
        await log('task.reopened')
      }
    }
    if (next.status === 'completed') {
      next.blocked = false
      next.blockedReason = undefined
    } else if (next.blocked !== cur.blocked) {
      await log(next.blocked ? 'task.blocked' : 'task.unblocked', next.blocked ? { reason: next.blockedReason ?? '' } : undefined)
      if (!next.blocked) next.blockedReason = undefined
    }
    if (next.priority !== cur.priority) await log('task.priority_changed', { from: cur.priority, to: next.priority })
    await db.tasks.put(next)
    return next
  })
}

/**
 * Kanban placement. Columns are sorted by priority, so manual ordering only applies inside the same
 * priority: the task is inserted next to `overId` when both share a priority, otherwise it goes last in its group.
 */
export async function placeTask(taskId: string, status: TaskStatus, overId?: string | null): Promise<void> {
  await db.transaction('rw', db.tasks, db.activity, async () => {
    const task = await db.tasks.get(taskId)
    if (!task) return
    if (task.status !== status) await updateTask(taskId, { status })
    const all = await db.tasks.where('projectId').equals(task.projectId).toArray()
    const group = sortByPriority(all.filter((t) => t.status === status && t.priority === task.priority))
    const from = group.findIndex((t) => t.id === taskId)
    const over = overId ? group.findIndex((t) => t.id === overId) : -1
    let ordered = group
    if (over >= 0 && from >= 0 && from !== over) ordered = arrayMove(group, from, over)
    else if (over >= 0 && from < 0) ordered = [...group.slice(0, over), group.find((t) => t.id === taskId)!, ...group.slice(over)]
    await db.tasks.bulkPut(ordered.map((t, i) => ({ ...t, order: i })))
  })
}

export const taskStatusRank: Record<TaskStatus, number> = { todo: 0, in_progress: 1, completed: 2 }
export const priorityRank = (p: Priority): number => PRIORITY_RANK[p]
