import { beforeEach, describe, expect, it } from 'vitest'
import { AtlasDB, db } from '@/db/db'
import { archiveProject, createProject, unarchiveProject } from '@/db/projects'
import { makeProject, projectInput, resetDb } from '@/test/helpers'

beforeEach(resetDb)

describe('projects', () => {
  it('persists a new project after a "refresh" (a brand-new database connection)', async () => {
    const p = await makeProject('Atlas')
    const reopened = new AtlasDB() // simulates reloading the page
    const stored = await reopened.projects.get(p.id)
    expect(stored).toMatchObject({ name: 'Atlas', archived: false })
    expect(stored?.settings.releaseChecklist.length).toBeGreaterThan(0)
    reopened.close()
  })

  it('creates the initial plan the user asked for', async () => {
    const p = await makeProject('Planned', { milestones: ['Setup', 'Build'], topics: ['Bits'], firstTask: 'Init repo' })
    expect(await db.milestones.where('projectId').equals(p.id).count()).toBe(2)
    expect(await db.lessons.where('projectId').equals(p.id).count()).toBe(1)
    expect((await db.tasks.where('projectId').equals(p.id).toArray())[0]).toMatchObject({ title: 'Init repo', status: 'todo', priority: 'low' })
  })

  it('requires a name and archives without losing data', async () => {
    await expect(createProject({ ...projectInput(), name: '   ' })).rejects.toThrow()
    const p = await makeProject('Keep me', { milestones: [], topics: [], firstTask: 'task' })
    await archiveProject(p.id)
    expect((await db.projects.get(p.id))?.archived).toBe(true)
    expect(await db.tasks.where('projectId').equals(p.id).count()).toBe(1)
    await unarchiveProject(p.id)
    expect((await db.projects.get(p.id))?.archived).toBe(false)
  })
})
