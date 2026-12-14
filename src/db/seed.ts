import { db, getMeta, setMeta } from './db'
import { applyBackup } from './importer'
import { parseBackup } from './importer'
import { nowIso } from '@/lib/utils'

/**
 * Local-only demo data. The file lives in the git-ignored `demo-data/` folder and is picked up only when it
 * exists on this machine, so the public repository and CI builds never contain it.
 */
const demoFiles = import.meta.glob('../../demo-data/*.local.json', { query: '?raw', import: 'default' }) as Record<string, () => Promise<string>>

/** Set VITE_DISABLE_DEMO=1 (the end-to-end tests do) to ignore any local demo file. */
export const demoAvailable = (): boolean => import.meta.env.VITE_DISABLE_DEMO !== '1' && Object.keys(demoFiles).length > 0

async function loadDemo() {
  const load = Object.values(demoFiles)[0]
  if (!load) throw new Error('No local demo data found.')
  const parsed = parseBackup(await load())
  if (!parsed.ok) throw new Error(`The local demo file is invalid:\n${parsed.errors.join('\n')}`)
  return parsed.value
}

async function markOpened(ids: string[]) {
  for (const id of ids) await db.projects.update(id, { lastOpenedAt: nowIso() })
}

/** Seeds the demo project once, on the first local start. Deleting it later does not bring it back. */
export async function seedDemoIfFirstRun(): Promise<void> {
  if (!demoAvailable() || (await getMeta<boolean>('demoSeeded'))) return
  try {
    const { projectIds } = await applyBackup(await loadDemo(), 'merge')
    await markOpened(projectIds)
    await setMeta('demoSeeded', true)
  } catch (e) {
    console.warn('Demo seeding skipped:', e)
  }
}

/** Restoring always creates a fresh local copy with new IDs. */
export async function restoreDemo(copySuffix?: string): Promise<string[]> {
  const { projectIds } = await applyBackup(await loadDemo(), 'copy', { copySuffix })
  await markOpened(projectIds)
  return projectIds
}
