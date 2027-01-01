import { db } from './db'
import python from '@/content/packs/python.json'
import pillow from '@/content/packs/pillow.json'
import pytest from '@/content/packs/pytest.json'
import git from '@/content/packs/git.json'
import c from '@/content/packs/c.json'
import cpp from '@/content/packs/cpp.json'
import csharp from '@/content/packs/csharp.json'
import dotnetBcl from '@/content/packs/dotnet-bcl.json'
import dotnetCli from '@/content/packs/dotnet-cli.json'
import docker from '@/content/packs/docker.json'
import pip from '@/content/packs/pip.json'
import uv from '@/content/packs/uv.json'
import linux from '@/content/packs/linux.json'
import bash from '@/content/packs/bash.json'
import sql from '@/content/packs/sql.json'
import { packFileSchema, type CheatEntry, type PackFile } from '@/domain/schemas'
import { nowIso, slugify, uid, uniq } from '@/lib/utils'
import { parseJsonText, validate, type Result } from '@/lib/validation'

/** Premade pack data lives in src/content/packs, separate from UI code. */
export const PREMADE_PACKS: PackFile[] = [python, pillow, pytest, git, c, cpp, csharp, dotnetBcl, dotnetCli, docker, pip, uv, linux, bash, sql].map((p) => packFileSchema.parse(p))

export const CUSTOM_PACK_IDS = { pl: 'custom-pl', cli: 'custom-cli' } as const

async function writePack(pack: PackFile, premade: boolean): Promise<void> {
  const used = new Set<string>()
  const entries: CheatEntry[] = pack.entries.map((e, i) => {
    let id = e.id ?? `${pack.id}:${slugify(e.name) || i}`
    while (used.has(id)) id += `-${i}`
    used.add(id)
    return { ...e, id, packId: pack.id, projectId: null, custom: false, copyOf: null }
  })
  await db.transaction('rw', db.cheatsheetPacks, db.cheatsheetEntries, async () => {
    await db.cheatsheetPacks.put({ id: pack.id, tab: pack.tab, name: pack.name, language: pack.language, layer: pack.layer, version: pack.version, description: pack.description, premade })
    await db.cheatsheetEntries.where('packId').equals(pack.id).filter((e) => !e.projectId).delete()
    await db.cheatsheetEntries.bulkPut(entries)
  })
}

/** Installs or upgrades the bundled packs. Safe to run on every start. */
export async function ensurePremadePacks(): Promise<void> {
  for (const pack of PREMADE_PACKS) {
    const cur = await db.cheatsheetPacks.get(pack.id)
    if (!cur || !cur.premade || cur.version < pack.version) await writePack(pack, true)
  }
  for (const tab of ['pl', 'cli'] as const) {
    const id = CUSTOM_PACK_IDS[tab]
    if (!(await db.cheatsheetPacks.get(id))) {
      await db.cheatsheetPacks.put({ id, tab, name: 'Custom entries', layer: tab === 'pl' ? 'language' : 'tool', version: 1, premade: true })
    }
  }
}

export const parsePackJson = (text: string): Result<PackFile> => {
  const j = parseJsonText(text)
  return j.ok ? validate(packFileSchema, j.value) : j
}

export async function importPack(pack: PackFile): Promise<void> {
  const cur = await db.cheatsheetPacks.get(pack.id)
  if (cur?.premade) throw new Error(`The ID "${pack.id}" belongs to a built-in pack. Choose a different pack ID.`)
  await writePack(pack, false)
}

export async function deleteUserPack(packId: string): Promise<void> {
  await db.transaction('rw', db.cheatsheetPacks, db.cheatsheetEntries, db.projects, async () => {
    const pack = await db.cheatsheetPacks.get(packId)
    if (!pack || pack.premade) return
    await db.cheatsheetEntries.where('packId').equals(packId).delete()
    await db.cheatsheetPacks.delete(packId)
    const projects = await db.projects.toArray()
    for (const p of projects.filter((x) => x.packIds.includes(packId))) await db.projects.update(p.id, { packIds: p.packIds.filter((i) => i !== packId) })
  })
}

/* ---------- project-specific customisation ---------- */
export interface CustomEntryInput {
  name: string
  syntax: string
  short?: string
  description?: string
  category: string
  tags?: string[]
  docsUrl?: string
  dangerous?: boolean
  danger?: string
  tab: 'pl' | 'cli'
  packId?: string
}

export async function saveCustomEntry(projectId: string, input: CustomEntryInput, id?: string): Promise<CheatEntry> {
  const pack = input.packId ? await db.cheatsheetPacks.get(input.packId) : undefined
  const entry: CheatEntry = {
    id: id ?? uid(), packId: pack ? pack.id : CUSTOM_PACK_IDS[input.tab], projectId, custom: true, copyOf: null,
    name: input.name.trim(), syntax: input.syntax, short: input.short ?? '', description: input.description ?? '', category: input.category.trim() || 'General',
    tags: input.tags ?? [], docsUrl: input.docsUrl || undefined, dangerous: !!input.dangerous, danger: input.dangerous ? input.danger : undefined, examples: [], mistakes: [],
  }
  const cur = id ? await db.cheatsheetEntries.get(id) : undefined
  await db.cheatsheetEntries.put({ ...entry, copyOf: cur?.copyOf ?? null, examples: cur?.examples ?? [], mistakes: cur?.mistakes ?? [] })
  return entry
}

export const deleteCustomEntry = (id: string) => db.cheatsheetEntries.delete(id)

/** Shared premade entries are never edited. Editing starts from a project-specific copy, and the original is hidden. */
export async function copyEntryToProject(entryId: string, projectId: string): Promise<CheatEntry> {
  return db.transaction('rw', db.cheatsheetEntries, db.projects, async () => {
    const src = await db.cheatsheetEntries.get(entryId)
    const project = await db.projects.get(projectId)
    if (!src || !project) throw new Error('Entry not found.')
    const copy: CheatEntry = { ...src, id: uid(), projectId, custom: true, copyOf: src.id }
    await db.cheatsheetEntries.add(copy)
    await db.projects.update(projectId, { hiddenEntryIds: uniq([...project.hiddenEntryIds, src.id]), updatedAt: nowIso() })
    return copy
  })
}

export async function setEntryHidden(projectId: string, entryId: string, hidden: boolean): Promise<void> {
  const p = await db.projects.get(projectId)
  if (!p) return
  const set = new Set(p.hiddenEntryIds)
  if (hidden) set.add(entryId)
  else set.delete(entryId)
  await db.projects.update(projectId, { hiddenEntryIds: [...set], updatedAt: nowIso() })
}

export async function setProjectPacks(projectId: string, packIds: string[]): Promise<void> {
  await db.projects.update(projectId, { packIds: uniq(packIds), updatedAt: nowIso() })
}

/** Favorites are global on the global Cheat Sheet and per project inside a project. */
export async function toggleFavorite(entryId: string, projectId?: string): Promise<void> {
  if (projectId) {
    const p = await db.projects.get(projectId)
    if (!p) return
    const set = new Set(p.favoriteEntryIds)
    if (set.has(entryId)) set.delete(entryId)
    else set.add(entryId)
    await db.projects.update(projectId, { favoriteEntryIds: [...set] })
    return
  }
  const cur = ((await db.meta.get('favorites'))?.value as string[] | undefined) ?? []
  await db.meta.put({ key: 'favorites', value: cur.includes(entryId) ? cur.filter((i) => i !== entryId) : [...cur, entryId] })
}

/** Technology names (lower case) mapped to the packs that fit them. */
const STACK_PACKS: Record<string, string[]> = {
  python: ['python'], pillow: ['pillow'], pytest: ['pytest'], git: ['git'],
  c: ['c'], 'c++': ['cpp'], 'c#': ['csharp', 'dotnet-bcl', 'dotnet-cli'], '.net': ['csharp', 'dotnet-bcl', 'dotnet-cli'],
  'asp.net core': ['dotnet-bcl', 'dotnet-cli'], docker: ['docker'], pip: ['pip'], uv: ['uv'],
}

/** Suggest packs for a technology stack (languages, libraries, frameworks, tools). Only packs that exist are returned. */
export function suggestPackIds(names: string[]): string[] {
  const known = new Set(PREMADE_PACKS.map((p) => p.id))
  return uniq(names.flatMap((n) => STACK_PACKS[n.trim().toLowerCase()] ?? []).filter((id) => known.has(id)))
}
