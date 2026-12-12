import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'
import type { ActivityEvent, Project, Task } from '@/domain/schemas'

/** `undefined` while the first query is still loading. */
export const useProjects = (): Project[] | undefined => useLiveQuery(() => db.projects.toArray(), [])
export const useProject = (id?: string): Project | undefined | null =>
  useLiveQuery(async () => (id ? ((await db.projects.get(id)) ?? null) : null), [id])

function useRows<T>(query: (projectId: string) => Promise<T[]>, projectId: string): T[] {
  return useLiveQuery(() => query(projectId), [projectId], [] as T[])
}

export const useTasks = (projectId: string) => useRows(() => db.tasks.where('projectId').equals(projectId).toArray(), projectId)
export const useMilestones = (projectId: string) => useRows(() => db.milestones.where('projectId').equals(projectId).toArray(), projectId)
export const useLessons = (projectId: string) => useRows(() => db.lessons.where('projectId').equals(projectId).toArray(), projectId)
export const useSessions = (projectId: string) => useRows(() => db.learningSessions.where('projectId').equals(projectId).toArray(), projectId)
export const useNotes = (projectId: string) => useRows(() => db.notes.where('projectId').equals(projectId).toArray(), projectId)
export const useReleases = (projectId: string) => useRows(() => db.releases.where('projectId').equals(projectId).toArray(), projectId)
export const usePrereleases = (projectId: string) => useRows(() => db.prereleases.where('projectId').equals(projectId).toArray(), projectId)

export const useRoadmap = (projectId: string) => useLiveQuery(() => db.roadmaps.where('projectId').equals(projectId).first(), [projectId])
export const usePlan = (projectId: string) => useLiveQuery(() => db.learningPlans.where('projectId').equals(projectId).first(), [projectId])

export function useActivity(projectId: string, entityId?: string, limit = 50): ActivityEvent[] {
  return useLiveQuery(
    async () => {
      const q = entityId ? db.activity.where('entityId').equals(entityId) : db.activity.where('projectId').equals(projectId)
      return (await q.toArray()).sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit)
    },
    [projectId, entityId, limit],
    [] as ActivityEvent[],
  )
}

export function useAllTasks(): Task[] {
  return useLiveQuery(() => db.tasks.toArray(), [], [] as Task[])
}
