import type { Priority, RoadmapFile } from '@/domain/schemas'
import { uid } from '@/lib/utils'

export interface RoadmapTemplate {
  id: string
  name: string
  description: string
  milestones: Array<{ title: string; description?: string; tasks: Array<{ title: string; priority?: Priority }> }>
}

/** Premade roadmap templates. Tasks and milestones receive fresh IDs every time a template is applied. */
export const ROADMAP_TEMPLATES: RoadmapTemplate[] = [
  {
    id: 'mvp',
    name: 'Minimum viable product',
    description: 'A general path from idea to a first usable version.',
    milestones: [
      { title: 'Define scope', description: 'Decide what the first version must do.', tasks: [{ title: 'Write the problem statement', priority: 'high' }, { title: 'List must-have features' }, { title: 'Choose the stack' }] },
      { title: 'Build the core', tasks: [{ title: 'Set up the repository', priority: 'high' }, { title: 'Implement the main workflow', priority: 'high' }, { title: 'Add basic error handling' }] },
      { title: 'Test and polish', tasks: [{ title: 'Write automated tests', priority: 'high' }, { title: 'Fix known issues' }, { title: 'Update the README' }] },
      { title: 'First release', tasks: [{ title: 'Tag the release', priority: 'high' }, { title: 'Write release notes' }] },
    ],
  },
  {
    id: 'cli-tool',
    name: 'CLI tool',
    description: 'From argument parsing to a packaged command-line tool.',
    milestones: [
      { title: 'Command design', tasks: [{ title: 'Sketch commands, flags and exit codes', priority: 'high' }, { title: 'Pick an argument parsing approach' }] },
      { title: 'Core features', tasks: [{ title: 'Implement the main command', priority: 'high' }, { title: 'Add helpful error messages' }, { title: 'Add --help and --version' }] },
      { title: 'Quality', tasks: [{ title: 'Write unit tests', priority: 'high' }, { title: 'Test on a clean machine' }] },
      { title: 'Packaging', tasks: [{ title: 'Create the package metadata', priority: 'high' }, { title: 'Publish the first version' }] },
    ],
  },
  {
    id: 'web-app',
    name: 'Web app',
    description: 'Plan, build, test and ship a small web application.',
    milestones: [
      { title: 'Foundation', tasks: [{ title: 'Scaffold the project', priority: 'high' }, { title: 'Design the data model' }, { title: 'Set up routing' }] },
      { title: 'Main screens', tasks: [{ title: 'Build the primary screen', priority: 'high' }, { title: 'Build the details screen' }, { title: 'Add form validation' }] },
      { title: 'Quality and accessibility', tasks: [{ title: 'Test keyboard navigation' }, { title: 'Write component tests', priority: 'high' }] },
      { title: 'Deploy', tasks: [{ title: 'Create a production build', priority: 'high' }, { title: 'Write deployment notes' }] },
    ],
  },
  {
    id: 'library',
    name: 'Library or package',
    description: 'Design a clean API and publish it.',
    milestones: [
      { title: 'API design', tasks: [{ title: 'Write usage examples before the code', priority: 'high' }, { title: 'Decide on public vs private modules' }] },
      { title: 'Implementation', tasks: [{ title: 'Implement the core API', priority: 'high' }, { title: 'Add input validation' }] },
      { title: 'Documentation and tests', tasks: [{ title: 'Write the test suite', priority: 'high' }, { title: 'Document every public function' }] },
      { title: 'Publish', tasks: [{ title: 'Choose a version scheme' }, { title: 'Publish to the package registry', priority: 'high' }] },
    ],
  },
]

export function templateToFile(tpl: RoadmapTemplate): RoadmapFile {
  return {
    schemaVersion: 1,
    roadmap: { title: tpl.name, description: tpl.description },
    milestones: tpl.milestones.map((m) => ({
      id: uid(),
      title: m.title,
      description: m.description,
      tasks: m.tasks.map((t) => ({ id: uid(), title: t.title, priority: t.priority ?? 'normal' })),
    })),
  }
}
