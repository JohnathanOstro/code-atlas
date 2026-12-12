import { beforeEach, describe, expect, it } from 'vitest'
import { db } from '@/db/db'
import { addLesson } from '@/db/learning'
import { createRelease } from '@/db/releases'
import { addMilestone } from '@/db/roadmap'
import { createTask, updateTask } from '@/db/tasks'
import { buildRoadmapView, releaseCounts, taskStats } from '@/domain/helpers'
import { makeProject, resetDb } from '@/test/helpers'

beforeEach(resetDb)

describe('one canonical task shared by Kanban, Roadmap, Learning and Releases', () => {
  it('shows the same record everywhere and never copies it', async () => {
    const p = await makeProject()
    const ms = await addMilestone(p.id, { title: 'MVP' })
    const lesson = await addLesson(p.id, { title: 'Bits' })
    const rel = await createRelease(p.id, { version: '0.1.0' })
    const task = await createTask(p.id, { title: 'Parse header', milestoneId: ms.id })
    await updateTask(task.id, { lessonId: lesson.id, releaseId: rel.id })

    expect(await db.tasks.count()).toBe(1)

    // Edit through the "Kanban" path; every other view derives from the same row.
    await updateTask(task.id, { status: 'completed', title: 'Parse the header' })
    const tasks = await db.tasks.where('projectId').equals(p.id).toArray()
    const roadmap = buildRoadmapView(await db.milestones.toArray(), tasks)
    expect(roadmap[0].tasks.map((t) => t.id)).toEqual([task.id])
    expect(roadmap[0].tasks[0]).toMatchObject({ title: 'Parse the header', status: 'completed' })
    expect(roadmap[0].status).toBe('completed')
    expect(roadmap[0].stats.percent).toBe(100)
    expect(releaseCounts(tasks.filter((t) => t.releaseId === rel.id))).toEqual({ open: 0, completed: 1, blocked: 0 })
    expect(tasks.filter((t) => t.lessonId === lesson.id)).toHaveLength(1)
    expect(taskStats(tasks).percent).toBe(100)
  })

  it('does not publish a release when its tasks or checklist are completed', async () => {
    const p = await makeProject()
    const rel = await createRelease(p.id, { version: '1.0.0' })
    const task = await createTask(p.id, { title: 'Last task', releaseId: rel.id })
    await updateTask(task.id, { status: 'completed' })
    expect((await db.releases.get(rel.id))?.status).toBe('planned')
  })

  it('rejects duplicate versions within a project', async () => {
    const p = await makeProject()
    await createRelease(p.id, { version: '0.1.0' })
    await expect(createRelease(p.id, { version: ' 0.1.0 ' })).rejects.toThrow(/already exists/)
  })
})
