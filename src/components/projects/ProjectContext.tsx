import { createContext, useContext } from 'react'
import type { Project } from '@/domain/schemas'
import type { NewTaskInput } from '@/db/tasks'

export interface ProjectCtxValue {
  project: Project
  /** Open the task side panel (or close it with null). The open task lives in the URL (?task=ID) so links and Back work. */
  openTask: (id: string | null) => void
  openNewTask: (preset?: Partial<NewTaskInput>) => void
}

export const ProjectCtx = createContext<ProjectCtxValue | null>(null)

export function useProjectCtx(): ProjectCtxValue {
  const v = useContext(ProjectCtx)
  if (!v) throw new Error('useProjectCtx must be used inside a project page')
  return v
}
