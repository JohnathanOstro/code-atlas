import { db, type Snapshot, type SnapshotReason } from './db'
import { exportProjectBundle } from './bundle'
import { nowIso, uid } from '@/lib/utils'
import type { ProjectBundle } from '@/domain/schemas'

export const MAX_SNAPSHOTS_PER_PROJECT = 10

/**
 * Stores a full copy of a project locally. Only the latest ten per project are kept.
 * Callers that must not proceed without a snapshot let this throw and abort their transaction.
 */
export async function createSnapshot(projectId: string, reason: SnapshotReason, bundle?: ProjectBundle): Promise<Snapshot> {
  return db.transaction('rw', db.tables, async () => {
    const b = bundle ?? (await exportProjectBundle(projectId))
    const snap: Snapshot = { id: uid(), projectId, projectName: b.project.name, createdAt: nowIso(), reason, bundle: b }
    await db.snapshots.add(snap)
    const all = await db.snapshots.where('projectId').equals(projectId).sortBy('createdAt')
    const extra = all.slice(0, Math.max(0, all.length - MAX_SNAPSHOTS_PER_PROJECT))
    if (extra.length) await db.snapshots.bulkDelete(extra.map((s) => s.id))
    return snap
  })
}

export const listSnapshots = async (projectId?: string): Promise<Snapshot[]> => {
  const all = projectId ? await db.snapshots.where('projectId').equals(projectId).toArray() : await db.snapshots.toArray()
  return all.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export const deleteSnapshot = (id: string) => db.snapshots.delete(id)
