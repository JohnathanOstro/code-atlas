import { db } from './db'
import { exportProjectBundle, insertBundle, remapBundle } from './bundle'
import { createTask } from './tasks'
import { applyRoadmapImport, ensureRoadmap } from './roadmap'
import { applyLearningImport, ensurePlan } from './learning'
import { defaultChecklist } from '@/content/defaults'
import { nowIso, uid } from '@/lib/utils'
import {
  projectSchema,
  type LearningPlanFile,
  type Project,
  type ProjectIcon,
  type ProjectType,
  type RoadmapFile,
} from '@/domain/schemas'

export interface ProjectInput {
  name: string
  description?: string
  goal?: string
  type: ProjectType
  icon: ProjectIcon
  accent: string
  languages: string[]
  technologies: string[]
  tools: string[]
  localPath?: string
  commands: string[]
  repoUrl?: string
  packIds: string[]
}

export interface InitialPlan {
  milestones: string[]
  topics: string[]
  firstTask?: string
}

export interface CreateExtras {
  roadmap?: RoadmapFile
  learning?: LearningPlanFile
  /** Duplicate an existing project's content instead of starting blank. */
  duplicateFrom?: string
}

export async function createProject(input: ProjectInput, plan?: InitialPlan, extras: CreateExtras = {}): Promise<Project> {
  const name = input.name.trim()
  if (!name) throw new Error('A project name is required.')
  return db.transaction('rw', db.tables, async () => {
    const now = nowIso()
    let project: Project

    if (extras.duplicateFrom) {
      const copy = remapBundle(await exportProjectBundle(extras.duplicateFrom))
      project = { ...copy.project, ...input, name, id: copy.project.id, archived: false, createdAt: now, updatedAt: now, lastOpenedAt: null }
      await insertBundle({ ...copy, project, activity: [] })
    } else {
      project = projectSchema.parse({
        ...input,
        name,
        id: uid(),
        hiddenEntryIds: [],
        favoriteEntryIds: [],
        settings: { releaseChecklist: defaultChecklist() },
        archived: false,
        createdAt: now,
        updatedAt: now,
        lastOpenedAt: null,
      })
      await db.projects.add(project)
    }

    if (extras.roadmap) await applyRoadmapImport(project.id, extras.roadmap, 'merge')
    if (extras.learning) await applyLearningImport(project.id, extras.learning, 'merge')

    if (plan?.milestones.length) {
      const roadmap = await ensureRoadmap(project.id)
      await db.milestones.bulkAdd(
        plan.milestones.map((title, i) => ({ id: uid(), projectId: project.id, roadmapId: roadmap.id, title, order: i, createdAt: now, updatedAt: now })),
      )
    }
    if (plan?.topics.length) {
      const lp = await ensurePlan(project.id)
      await db.lessons.bulkAdd(
        plan.topics.map((title, i) => ({
          id: uid(), projectId: project.id, planId: lp.id, order: i, title, topics: [title], status: 'not_started' as const,
          resources: [], exercises: [], createdAt: now, updatedAt: now,
        })),
      )
    }
    if (plan?.firstTask?.trim()) await createTask(project.id, { title: plan.firstTask })
    return project
  })
}

export async function updateProject(id: string, patch: Partial<Omit<Project, 'id' | 'createdAt'>>): Promise<void> {
  const cur = await db.projects.get(id)
  if (!cur) throw new Error('Project not found.')
  await db.projects.put({ ...cur, ...patch, id, createdAt: cur.createdAt, updatedAt: nowIso() })
}

export const archiveProject = (id: string) => updateProject(id, { archived: true })
export const unarchiveProject = (id: string) => updateProject(id, { archived: false })

export async function touchProject(id: string): Promise<void> {
  await db.projects.update(id, { lastOpenedAt: nowIso() })
  try {
    localStorage.setItem('ca.lastProject', id)
  } catch {
    /* preference only */
  }
}
