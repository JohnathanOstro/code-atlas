import type { Table } from 'dexie'
import { db } from './db'
import { nowIso, uid } from '@/lib/utils'
import {
  APP_ID,
  SCHEMA_VERSION,
  type BackupFile,
  type PackFile,
  type ProjectBundle,
} from '@/domain/schemas'

type Row = { id: string; projectId?: string | null; [k: string]: unknown }

export const BUNDLE_KEYS = [
  'tasks',
  'roadmaps',
  'milestones',
  'learningPlans',
  'lessons',
  'sessions',
  'notes',
  'releases',
  'prereleases',
  'activity',
  'customEntries',
] as const
export type BundleKey = (typeof BUNDLE_KEYS)[number]

export function bundleTables(): Record<BundleKey, Table<Row, string>> {
  return {
    tasks: db.tasks,
    roadmaps: db.roadmaps,
    milestones: db.milestones,
    learningPlans: db.learningPlans,
    lessons: db.lessons,
    sessions: db.learningSessions,
    notes: db.notes,
    releases: db.releases,
    prereleases: db.prereleases,
    activity: db.activity,
    customEntries: db.cheatsheetEntries,
  } as unknown as Record<BundleKey, Table<Row, string>>
}

const rowsOf = (b: ProjectBundle, k: BundleKey): Row[] => b[k] as unknown as Row[]

export async function exportProjectBundle(projectId: string): Promise<ProjectBundle> {
  return db.transaction('r', db.tables, async () => {
    const project = await db.projects.get(projectId)
    if (!project) throw new Error(`Project ${projectId} was not found.`)
    const tables = bundleTables()
    const out: Record<string, unknown> = { project }
    for (const k of BUNDLE_KEYS) out[k] = await tables[k].where('projectId').equals(projectId).toArray()
    return out as unknown as ProjectBundle
  })
}

export async function deleteProjectRows(projectId: string): Promise<void> {
  const tables = bundleTables()
  for (const k of BUNDLE_KEYS) await tables[k].where('projectId').equals(projectId).delete()
  await db.projects.delete(projectId)
}

export async function insertBundle(b: ProjectBundle): Promise<void> {
  await db.projects.put(b.project)
  const tables = bundleTables()
  for (const k of BUNDLE_KEYS) {
    const rows = rowsOf(b, k)
    if (rows.length) await tables[k].bulkPut(rows)
  }
}

/** Cross-reference fields and the bundle collection each one must point into. */
const REF_FIELDS: Partial<Record<BundleKey, string[]>> = {
  tasks: ['lessonId', 'milestoneId', 'releaseId'],
  milestones: ['roadmapId'],
  lessons: ['planId'],
  sessions: ['lessonId'],
  notes: ['taskId', 'lessonId', 'milestoneId', 'releaseId'],
  releases: ['milestoneId'],
  prereleases: ['releaseId'],
}
const REF_TARGET: Record<string, BundleKey> = {
  lessonId: 'lessons',
  milestoneId: 'milestones',
  releaseId: 'releases',
  taskId: 'tasks',
  roadmapId: 'roadmaps',
  planId: 'learningPlans',
}

/** Returns a message for every reference that points at something missing from the bundle. */
export function findBrokenRelations(b: ProjectBundle, prefix = ''): string[] {
  const ids = {} as Record<BundleKey, Set<string>>
  for (const k of BUNDLE_KEYS) ids[k] = new Set(rowsOf(b, k).map((r) => r.id))
  const issues: string[] = []
  for (const [key, fields] of Object.entries(REF_FIELDS) as Array<[BundleKey, string[]]>) {
    rowsOf(b, key).forEach((row, i) => {
      for (const f of fields) {
        const ref = row[f]
        if (typeof ref === 'string' && ref && !ids[REF_TARGET[f]].has(ref)) {
          const label = String(row.title ?? row.version ?? row.id).slice(0, 40)
          issues.push(`${prefix}${key}[${i}] ("${label}").${f}: points to "${ref}", which does not exist in this file. Remove the link or include the missing item.`)
        }
      }
    })
  }
  return issues
}

/** Create-copy support: fresh IDs for every record, with internal references rewritten. */
export function remapBundle(b: ProjectBundle): ProjectBundle {
  const map = new Map<string, string>()
  const fresh = (old: string) => {
    let n = map.get(old)
    if (!n) {
      n = uid()
      map.set(old, n)
    }
    return n
  }
  fresh(b.project.id)
  for (const k of BUNDLE_KEYS) rowsOf(b, k).forEach((r) => fresh(r.id))
  const pid = map.get(b.project.id)!
  const out: Record<string, unknown> = { project: { ...b.project, id: pid } }
  for (const k of BUNDLE_KEYS) {
    out[k] = rowsOf(b, k).map((r) => {
      const o: Row = { ...r, id: fresh(r.id), projectId: pid }
      for (const f of REF_FIELDS[k] ?? []) if (typeof o[f] === 'string') o[f] = map.get(o[f] as string) ?? o[f]
      if (k === 'activity' && typeof o.entityId === 'string') o.entityId = map.get(o.entityId) ?? o.entityId
      return o
    })
  }
  return out as unknown as ProjectBundle
}

export async function exportUserPacks(): Promise<PackFile[]> {
  const packs = (await db.cheatsheetPacks.toArray()).filter((p) => !p.premade)
  const out: PackFile[] = []
  for (const p of packs) {
    const entries = (await db.cheatsheetEntries.where('packId').equals(p.id).toArray()).filter((e) => !e.projectId)
    out.push({
      schemaVersion: SCHEMA_VERSION,
      id: p.id,
      tab: p.tab,
      name: p.name,
      language: p.language,
      layer: p.layer,
      version: p.version,
      description: p.description,
      entries: entries.map(({ packId: _p, projectId: _j, custom: _c, copyOf: _o, ...rest }) => rest),
    })
  }
  return out
}

export async function buildBackupFile(kind: 'backup' | 'project', projectIds?: string[]): Promise<BackupFile> {
  return db.transaction('r', db.tables, async () => {
    const ids = projectIds ?? ((await db.projects.toCollection().primaryKeys()) as string[])
    const projects: ProjectBundle[] = []
    for (const id of ids) projects.push(await exportProjectBundle(id))
    return {
      app: APP_ID,
      schemaVersion: SCHEMA_VERSION,
      kind,
      exportedAt: nowIso(),
      projects,
      packs: kind === 'backup' ? await exportUserPacks() : [],
      globalFavoriteEntryIds: kind === 'backup' ? (((await db.meta.get('favorites'))?.value as string[] | undefined) ?? []) : [],
    } as BackupFile
  })
}
