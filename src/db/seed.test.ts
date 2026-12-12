import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db/db'
import { demoAvailable, restoreDemo, seedDemoIfFirstRun } from '@/db/seed'
import { findBrokenRelations, exportProjectBundle } from '@/db/bundle'
import { resetDb } from '@/test/helpers'

beforeEach(resetDb)

// The demo file lives in the git-ignored demo-data/ folder, so this suite only runs on a machine that has it.
describe.skipIf(!demoAvailable())('local demo project', () => {
  it('seeds once on first start with valid links and the required content', async () => {
    await seedDemoIfFirstRun()
    await seedDemoIfFirstRun()
    expect(await db.projects.count()).toBe(1)
    const b = await exportProjectBundle((await db.projects.toArray())[0].id)
    expect(findBrokenRelations(b)).toEqual([])
    expect(b.lessons).toHaveLength(12)
    expect(b.milestones.length).toBeGreaterThanOrEqual(5)
    expect(b.milestones.length).toBeLessThanOrEqual(6)
    expect(b.tasks.length).toBeGreaterThanOrEqual(20)
    expect(b.tasks.length).toBeLessThanOrEqual(30)
    expect(b.notes.length).toBeGreaterThanOrEqual(4)
    expect(b.releases[0]).toMatchObject({ version: '0.1.0', status: 'planned' })
    expect(b.prereleases.map((p) => p.kind).sort()).toEqual(['alpha', 'beta', 'rc'])
    expect(b.project.packIds).toEqual(expect.arrayContaining(['python', 'pillow', 'pytest', 'git']))
  })

  it('can be deleted without reseeding and restored as a fresh copy', async () => {
    await seedDemoIfFirstRun()
    await db.projects.clear()
    await seedDemoIfFirstRun()
    expect(await db.projects.count()).toBe(0)
    const [id] = await restoreDemo()
    expect(await db.projects.get(id)).toBeTruthy()
    const [second] = await restoreDemo(' (copy)')
    expect(second).not.toBe(id)
  })
})
