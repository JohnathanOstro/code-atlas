import { db } from './db'
import { BUNDLE_KEYS, bundleTables, deleteProjectRows, findBrokenRelations, insertBundle, remapBundle } from './bundle'
import { createSnapshot } from './snapshots'
import { APP_ID, SCHEMA_VERSION, backupSchema, type BackupFile, type ProjectBundle } from '@/domain/schemas'
import { nowIso, pick, uniq } from '@/lib/utils'
import { parseJsonText, validate, type Result } from '@/lib/validation'

export type ImportMode = 'copy' | 'merge' | 'replace'

/** Parse and fully validate a backup or project file. Nothing is written. */
export function parseBackup(text: string): Result<BackupFile> {
  const json = parseJsonText(text)
  if (!json.ok) return json
  const parsed = validate(backupSchema, json.value)
  if (!parsed.ok) return parsed
  const broken = parsed.value.projects.flatMap((b, i) => findBrokenRelations(b, `projects[${i}].`))
  if (broken.length) return { ok: false, errors: broken.slice(0, 40) }
  return parsed
}

export interface ImportPreview {
  projects: Array<{ id: string; name: string; exists: boolean; counts: Record<string, number>; conflicts: string[] }>
  packs: number
}

const rowsOf = (b: ProjectBundle, k: (typeof BUNDLE_KEYS)[number]) => b[k] as unknown as Array<{ id: string; projectId?: string | null }>

async function foreignConflicts(b: ProjectBundle): Promise<string[]> {
  const tables = bundleTables()
  const issues: string[] = []
  for (const k of BUNDLE_KEYS) {
    const rows = rowsOf(b, k)
    const existing = await tables[k].bulkGet(rows.map((r) => r.id))
    existing.forEach((e, i) => {
      if (e && e.projectId !== b.project.id) issues.push(`${k}: record "${rows[i].id}" already belongs to another project. Use “Create copy” instead.`)
    })
  }
  return issues.slice(0, 10)
}

export async function previewBackup(file: BackupFile): Promise<ImportPreview> {
  const projects: ImportPreview['projects'] = []
  for (const b of file.projects) {
    const exists = !!(await db.projects.get(b.project.id))
    const counts: Record<string, number> = {}
    for (const k of BUNDLE_KEYS) counts[k] = rowsOf(b, k).length
    projects.push({ id: b.project.id, name: b.project.name, exists, counts, conflicts: await foreignConflicts(b) })
  }
  return { projects, packs: file.packs.length }
}

/** Fields refreshed from the imported file for records that already exist; everything else (progress, notes, history) stays local. */
const MERGE_FIELDS: Partial<Record<(typeof BUNDLE_KEYS)[number], string[]>> = {
  tasks: ['title', 'description', 'priority', 'dueDate', 'tags'],
  milestones: ['title', 'description', 'targetDate', 'order'],
  lessons: ['title', 'topics', 'resources', 'exercises', 'estimatedMinutes', 'order'],
  releases: ['name', 'description', 'plannedDate'],
}

async function mergeBundle(b: ProjectBundle): Promise<void> {
  const tables = bundleTables()
  for (const k of BUNDLE_KEYS) {
    const rows = rowsOf(b, k)
    if (!rows.length) continue
    const existing = await tables[k].bulkGet(rows.map((r) => r.id))
    await tables[k].bulkPut(
      rows.map((r, i) => {
        const cur = existing[i]
        return cur ? { ...cur, ...pick(r, MERGE_FIELDS[k] ?? []) } : r
      }),
    )
  }
}

async function upsertPacks(file: BackupFile): Promise<void> {
  for (const p of file.packs) {
    const cur = await db.cheatsheetPacks.get(p.id)
    if (cur?.premade) continue // shared premade packs are never overwritten
    await db.cheatsheetPacks.put({ id: p.id, tab: p.tab, name: p.name, language: p.language, layer: p.layer, version: p.version, description: p.description, premade: false })
    await db.cheatsheetEntries.where('packId').equals(p.id).filter((e) => !e.projectId).delete()
    await db.cheatsheetEntries.bulkPut(
      p.entries.map((e, i) => ({ ...e, id: e.id ?? `${p.id}:${i}`, packId: p.id, projectId: null, custom: false, copyOf: null })),
    )
  }
  if (file.globalFavoriteEntryIds.length) {
    const cur = ((await db.meta.get('favorites'))?.value as string[] | undefined) ?? []
    await db.meta.put({ key: 'favorites', value: uniq([...cur, ...file.globalFavoriteEntryIds]) })
  }
}

/**
 * Apply an already-validated file. Everything happens in one transaction, so a failure at any
 * point (including a failed snapshot before Replace) leaves existing data untouched.
 */
export async function applyBackup(
  file: BackupFile,
  mode: ImportMode,
  opts: { copySuffix?: string; name?: string } = {},
): Promise<{ projectIds: string[] }> {
  const projectIds: string[] = []
  await db.transaction('rw', db.tables, async () => {
    for (const original of file.projects) {
      const exists = !!(await db.projects.get(original.project.id))
      let b = original
      if (mode === 'copy') {
        b = remapBundle(original)
        const sameName = (await db.projects.toArray()).some((p) => p.name === b.project.name)
        const name = opts.name ?? (sameName ? `${b.project.name}${opts.copySuffix ?? ' (copy)'}` : b.project.name)
        b = { ...b, project: { ...b.project, name, archived: false, updatedAt: nowIso() } }
        await insertBundle(b)
      } else {
        const conflicts = await foreignConflicts(b)
        if (conflicts.length) throw new Error(conflicts[0])
        if (mode === 'replace' && exists) {
          await createSnapshot(b.project.id, 'import-replace')
          await deleteProjectRows(b.project.id)
          await insertBundle(b)
        } else if (mode === 'merge' && exists) await mergeBundle(b)
        else await insertBundle(b)
      }
      projectIds.push(b.project.id)
    }
    await upsertPacks(file)
  })
  return { projectIds }
}

export async function restoreSnapshot(snapshotId: string): Promise<void> {
  const snap = await db.snapshots.get(snapshotId)
  if (!snap) throw new Error('Snapshot not found.')
  const file: BackupFile = {
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    kind: 'project',
    exportedAt: nowIso(),
    projects: [snap.bundle],
    packs: [],
    globalFavoriteEntryIds: [],
  }
  await applyBackup(file, 'replace')
}
