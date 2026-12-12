import Dexie, { type EntityTable } from 'dexie'
import type {
  ActivityEvent,
  CheatEntry,
  CheatPack,
  LearningPlan,
  LearningSession,
  Lesson,
  Milestone,
  Note,
  Prerelease,
  Project,
  ProjectBundle,
  Release,
  Roadmap,
  Task,
} from '@/domain/schemas'

export interface TrashItem {
  id: string
  kind: 'project' | 'task' | 'note'
  projectId: string
  entityId: string
  title: string
  deletedAt: string
  /** The full record (or, for projects, the full project bundle) so it can be restored exactly. */
  payload: unknown
}

export type SnapshotReason =
  | 'roadmap-replace'
  | 'learning-replace'
  | 'import-replace'
  | 'permanent-delete'
  | 'manual'

export interface Snapshot {
  id: string
  projectId: string
  projectName: string
  createdAt: string
  reason: SnapshotReason
  bundle: ProjectBundle
}

export interface MetaRow {
  key: string
  value: unknown
}

/**
 * All application data lives in IndexedDB. Booleans are not valid IndexedDB keys,
 * so flags such as `archived` are filtered in memory instead of being indexed.
 */
export class AtlasDB extends Dexie {
  projects!: EntityTable<Project, 'id'>
  tasks!: EntityTable<Task, 'id'>
  roadmaps!: EntityTable<Roadmap, 'id'>
  milestones!: EntityTable<Milestone, 'id'>
  learningPlans!: EntityTable<LearningPlan, 'id'>
  lessons!: EntityTable<Lesson, 'id'>
  learningSessions!: EntityTable<LearningSession, 'id'>
  notes!: EntityTable<Note, 'id'>
  releases!: EntityTable<Release, 'id'>
  prereleases!: EntityTable<Prerelease, 'id'>
  cheatsheetPacks!: EntityTable<CheatPack, 'id'>
  cheatsheetEntries!: EntityTable<CheatEntry, 'id'>
  trash!: EntityTable<TrashItem, 'id'>
  activity!: EntityTable<ActivityEvent, 'id'>
  snapshots!: EntityTable<Snapshot, 'id'>
  meta!: EntityTable<MetaRow, 'key'>

  constructor(name = 'code-atlas') {
    super(name)
    this.version(1).stores({
      projects: 'id, lastOpenedAt, updatedAt',
      tasks: 'id, projectId, status, milestoneId, lessonId, releaseId, dueDate',
      roadmaps: 'id, projectId',
      milestones: 'id, projectId, roadmapId',
      learningPlans: 'id, projectId',
      lessons: 'id, projectId, planId',
      learningSessions: 'id, projectId, lessonId',
      notes: 'id, projectId, updatedAt',
      releases: 'id, projectId',
      prereleases: 'id, projectId, releaseId',
      cheatsheetPacks: 'id, tab',
      cheatsheetEntries: 'id, packId, projectId',
      trash: 'id, projectId, kind, deletedAt',
      activity: 'id, projectId, entityId, at',
      snapshots: 'id, projectId, createdAt',
      meta: 'key',
    })
  }
}

export const db = new AtlasDB()

export async function getMeta<T>(key: string): Promise<T | undefined> {
  return (await db.meta.get(key))?.value as T | undefined
}
export const setMeta = (key: string, value: unknown) => db.meta.put({ key, value })
