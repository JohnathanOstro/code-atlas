import { db } from './db'
import { logActivity } from './activity'
import { checklistFrom, defaultChecklist } from '@/content/defaults'
import type { Prerelease, PrereleaseKind, Release, ReleaseStatus } from '@/domain/schemas'
import { nowIso, uid } from '@/lib/utils'

export class VersionTakenError extends Error {
  constructor(version: string) {
    super(`Version "${version}" already exists in this project.`)
  }
}

const norm = (v: string) => v.trim().toLowerCase()

/** Release and prerelease versions share one namespace inside a project. */
export async function isVersionTaken(projectId: string, version: string, excludeId?: string): Promise<boolean> {
  const [rels, pres] = await Promise.all([
    db.releases.where('projectId').equals(projectId).toArray(),
    db.prereleases.where('projectId').equals(projectId).toArray(),
  ])
  const v = norm(version)
  return rels.some((r) => r.id !== excludeId && norm(r.version) === v) || pres.some((p) => p.id !== excludeId && norm(p.version) === v)
}

export interface ReleaseInput {
  version: string
  name?: string
  description?: string
  plannedDate?: string | null
  milestoneId?: string | null
  status?: ReleaseStatus
}

export async function createRelease(projectId: string, input: ReleaseInput): Promise<Release> {
  return db.transaction('rw', db.tables, async () => {
    if (await isVersionTaken(projectId, input.version)) throw new VersionTakenError(input.version.trim())
    const project = await db.projects.get(projectId)
    const items = project?.settings.releaseChecklist?.length ? project.settings.releaseChecklist : defaultChecklist()
    const now = nowIso()
    const status = input.status ?? 'planned'
    const r: Release = {
      id: uid(), projectId, version: input.version.trim(), name: input.name?.trim() || undefined, description: input.description?.trim() || undefined,
      status, plannedDate: input.plannedDate || null, releasedAt: status === 'released' ? now : null, milestoneId: input.milestoneId || null,
      checklist: checklistFrom(items), createdAt: now, updatedAt: now,
    }
    await db.releases.add(r)
    await logActivity(projectId, 'release', r.id, 'release.created', { version: r.version })
    return r
  })
}

/** Status changes are always explicit. Completing tasks or checklist items never publishes a release. */
export async function updateRelease(id: string, patch: Partial<Omit<Release, 'id' | 'projectId' | 'createdAt'>>): Promise<Release> {
  return db.transaction('rw', db.tables, async () => {
    const cur = await db.releases.get(id)
    if (!cur) throw new Error('Release not found.')
    if (patch.version !== undefined && (await isVersionTaken(cur.projectId, patch.version, id))) throw new VersionTakenError(patch.version.trim())
    const now = nowIso()
    const next: Release = { ...cur, ...patch, version: patch.version?.trim() || cur.version, updatedAt: now }
    if (next.status !== cur.status) {
      await logActivity(cur.projectId, 'release', id, 'release.status_changed', { version: next.version, from: cur.status, to: next.status })
      next.releasedAt = next.status === 'released' ? (next.releasedAt ?? now) : null
    }
    await db.releases.put(next)
    return next
  })
}

export async function deleteRelease(id: string): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await db.tasks.where('releaseId').equals(id).modify({ releaseId: null })
    await db.notes.filter((n) => n.releaseId === id).modify({ releaseId: null })
    await db.prereleases.where('releaseId').equals(id).delete()
    await db.releases.delete(id)
  })
}

export interface PrereleaseInput {
  kind: PrereleaseKind
  version: string
  plannedDate?: string | null
  notes?: string
  copyChecklist: boolean
}

export async function addPrerelease(releaseId: string, input: PrereleaseInput): Promise<Prerelease> {
  return db.transaction('rw', db.tables, async () => {
    const release = await db.releases.get(releaseId)
    if (!release) throw new Error('Release not found.')
    if (await isVersionTaken(release.projectId, input.version)) throw new VersionTakenError(input.version.trim())
    const now = nowIso()
    const p: Prerelease = {
      id: uid(), projectId: release.projectId, releaseId, kind: input.kind, version: input.version.trim(), status: 'planned',
      plannedDate: input.plannedDate || null, releasedAt: null, notes: input.notes?.trim() || undefined,
      checklist: input.copyChecklist ? release.checklist.map((i) => ({ id: uid(), text: i.text, done: false })) : [],
      createdAt: now, updatedAt: now,
    }
    await db.prereleases.add(p)
    return p
  })
}

export async function updatePrerelease(id: string, patch: Partial<Omit<Prerelease, 'id' | 'projectId' | 'releaseId' | 'createdAt'>>): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    const cur = await db.prereleases.get(id)
    if (!cur) throw new Error('Prerelease not found.')
    if (patch.version !== undefined && (await isVersionTaken(cur.projectId, patch.version, id))) throw new VersionTakenError(patch.version.trim())
    const now = nowIso()
    const next: Prerelease = { ...cur, ...patch, version: patch.version?.trim() || cur.version, updatedAt: now }
    if (next.status !== cur.status) next.releasedAt = next.status === 'released' ? (next.releasedAt ?? now) : null
    await db.prereleases.put(next)
  })
}

export const deletePrerelease = (id: string) => db.prereleases.delete(id)

export const KIND_LABEL: Record<PrereleaseKind, string> = { alpha: 'alpha', beta: 'beta', rc: 'rc' }

/** Suggests the next label such as 0.1.0-alpha.2. */
export function suggestPrereleaseVersion(version: string, kind: PrereleaseKind, existing: Prerelease[]): string {
  const n = existing.filter((p) => p.kind === kind).length + 1
  return `${version}-${KIND_LABEL[kind]}.${n}`
}
