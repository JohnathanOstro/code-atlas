import { PRIORITY_RANK, type ChecklistItem, type Milestone, type Task } from './schemas'

export const isOpen = (t: Task): boolean => t.status !== 'completed'
export const isOverdue = (t: Task, today: string): boolean => isOpen(t) && !!t.dueDate && t.dueDate < today
export const isBlockedOpen = (t: Task): boolean => t.blocked && isOpen(t)

/** Priority first (Critical → Low), then manual order inside the same priority. */
export function sortByPriority(tasks: Task[]): Task[] {
  return [...tasks].sort(
    (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.order - b.order || a.createdAt.localeCompare(b.createdAt),
  )
}

export interface TaskStats {
  total: number
  completed: number
  open: number
  blocked: number
  percent: number
}

export function taskStats(tasks: Task[]): TaskStats {
  const total = tasks.length
  const completed = tasks.filter((t) => t.status === 'completed').length
  return {
    total,
    completed,
    open: total - completed,
    blocked: tasks.filter(isBlockedOpen).length,
    percent: total ? Math.round((completed / total) * 100) : 0,
  }
}

export type MilestoneStatus = 'planned' | 'in_progress' | 'completed'

export function milestoneStatus(tasks: Task[]): MilestoneStatus {
  if (!tasks.length) return 'planned'
  if (tasks.every((t) => t.status === 'completed')) return 'completed'
  return tasks.some((t) => t.status !== 'todo') ? 'in_progress' : 'planned'
}

export interface MilestoneView {
  milestone: Milestone
  tasks: Task[]
  stats: TaskStats
  status: MilestoneStatus
}

/** The roadmap is a view over canonical tasks: tasks are linked by `milestoneId`, never copied. */
export function buildRoadmapView(milestones: Milestone[], tasks: Task[]): MilestoneView[] {
  return [...milestones]
    .sort((a, b) => a.order - b.order)
    .map((milestone) => {
      const own = sortByPriority(tasks.filter((t) => t.milestoneId === milestone.id))
      return { milestone, tasks: own, stats: taskStats(own), status: milestoneStatus(own) }
    })
}

export const activeMilestone = (view: MilestoneView[]): MilestoneView | undefined =>
  view.find((v) => v.status !== 'completed') ?? undefined

export function releaseCounts(tasks: Task[]): { open: number; completed: number; blocked: number } {
  return {
    open: tasks.filter(isOpen).length,
    completed: tasks.filter((t) => t.status === 'completed').length,
    blocked: tasks.filter(isBlockedOpen).length,
  }
}

export const checklistProgress = (items: ChecklistItem[]): { done: number; total: number; percent: number } => {
  const done = items.filter((i) => i.done).length
  return { done, total: items.length, percent: items.length ? Math.round((done / items.length) * 100) : 0 }
}
