import { db } from '@/db/db'
import { createProject, type InitialPlan, type ProjectInput } from '@/db/projects'

export async function resetDb(): Promise<void> {
  await Promise.all(db.tables.map((t) => t.clear()))
}

export const projectInput = (name = 'Test project'): ProjectInput => ({
  name, type: 'cli_tool', icon: { kind: 'default' }, accent: '#5EA8FF', languages: ['Python'], technologies: [], tools: [], commands: [], packIds: [],
})

export const makeProject = (name?: string, plan?: InitialPlan) => createProject(projectInput(name), plan)
