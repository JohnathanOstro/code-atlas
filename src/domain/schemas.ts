import { z } from 'zod'
import { isDateOnly } from '@/lib/dates'

export const SCHEMA_VERSION = 1
export const APP_ID = 'code-atlas'

/* ---------- enums ---------- */
export const TASK_STATUSES = ['todo', 'in_progress', 'completed'] as const
export const PRIORITIES = ['low', 'normal', 'high', 'critical'] as const
export const PROJECT_TYPES = [
  'cli_tool',
  'web_app',
  'desktop_app',
  'programming_language',
  'operating_system',
  'library',
  'game_engine',
  'custom',
] as const
export const NOTE_TYPES = ['general', 'technical_decision', 'problem_solution', 'research', 'idea', 'release_note'] as const
export const RELEASE_STATUSES = ['planned', 'in_development', 'testing', 'released', 'cancelled'] as const
export const PRERELEASE_KINDS = ['alpha', 'beta', 'rc'] as const
export const LESSON_STATUSES = ['not_started', 'in_progress', 'complete', 'needs_review'] as const

export type TaskStatus = (typeof TASK_STATUSES)[number]
export type Priority = (typeof PRIORITIES)[number]
export type ProjectType = (typeof PROJECT_TYPES)[number]
export type NoteType = (typeof NOTE_TYPES)[number]
export type ReleaseStatus = (typeof RELEASE_STATUSES)[number]
export type PrereleaseKind = (typeof PRERELEASE_KINDS)[number]
export type LessonStatus = (typeof LESSON_STATUSES)[number]

export const PRIORITY_RANK: Record<Priority, number> = { critical: 0, high: 1, normal: 2, low: 3 }

/* ---------- primitives ---------- */
const id = z.string().min(1, 'Expected a non-empty ID string')
const text = z.string()
const strings = z.array(z.string()).default([])
const DATE_MESSAGE = 'Expected a real calendar date in YYYY-MM-DD format, for example 2026-01-31 (no time or timezone)'
export const dateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, DATE_MESSAGE)
  .refine(isDateOnly, DATE_MESSAGE)
export const isoUtc = z.string().datetime({
  message: 'Expected an ISO UTC timestamp such as 2026-01-31T09:00:00.000Z',
})

/* ---------- project ---------- */
export const iconSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('default') }),
  z.object({ kind: z.literal('image'), dataUrl: z.string().max(1_450_000, 'Logo images are limited to 1 MB') }),
  z.object({ kind: z.literal('initials'), text: z.string().max(3), bg: z.string() }),
  z.object({ kind: z.literal('builtin'), name: z.string(), color: z.string() }),
])
export type ProjectIcon = z.infer<typeof iconSchema>

export const projectSettingsSchema = z.object({
  openPanelOnCreate: z.boolean().default(true),
  showOverdue: z.boolean().default(true),
  releaseChecklist: z.array(z.string()).default([]),
  prereleaseCopiesChecklist: z.boolean().default(true),
})

export const projectSchema = z.object({
  id,
  name: z.string().trim().min(1, 'Expected a project name'),
  description: text.optional(),
  goal: text.optional(),
  type: z.enum(PROJECT_TYPES).default('custom'),
  icon: iconSchema.default({ kind: 'default' }),
  accent: z.string().default('#5EA8FF'),
  languages: strings,
  technologies: strings,
  tools: strings,
  localPath: text.optional(),
  commands: strings,
  repoUrl: text.optional(),
  packIds: strings,
  hiddenEntryIds: strings,
  favoriteEntryIds: strings,
  nextAction: text.optional(),
  settings: projectSettingsSchema.prefault({}),
  archived: z.boolean().default(false),
  createdAt: isoUtc,
  updatedAt: isoUtc,
  lastOpenedAt: isoUtc.nullish(),
})
export type Project = z.infer<typeof projectSchema>

/* ---------- tasks ---------- */
export const taskSchema = z.object({
  id,
  projectId: id,
  title: z.string().trim().min(1, 'Expected a task title'),
  description: text.optional(),
  status: z.enum(TASK_STATUSES),
  priority: z.enum(PRIORITIES),
  dueDate: dateOnly.nullish(),
  createdAt: isoUtc,
  updatedAt: isoUtc,
  completedAt: isoUtc.nullish(),
  tags: strings,
  blocked: z.boolean().default(false),
  blockedReason: text.optional(),
  lessonId: id.nullish(),
  milestoneId: id.nullish(),
  releaseId: id.nullish(),
  note: text.optional(),
  links: strings,
  order: z.number().default(0),
})
export type Task = z.infer<typeof taskSchema>

/* ---------- roadmap ---------- */
export const roadmapSchema = z.object({
  id,
  projectId: id,
  title: z.string().min(1),
  description: text.optional(),
  createdAt: isoUtc,
  updatedAt: isoUtc,
})
export type Roadmap = z.infer<typeof roadmapSchema>

export const milestoneSchema = z.object({
  id,
  projectId: id,
  roadmapId: id,
  title: z.string().trim().min(1, 'Expected a milestone title'),
  description: text.optional(),
  targetDate: dateOnly.nullish(),
  order: z.number().default(0),
  createdAt: isoUtc,
  updatedAt: isoUtc,
})
export type Milestone = z.infer<typeof milestoneSchema>

/* ---------- learning ---------- */
export const resourceSchema = z.object({ title: z.string().min(1, 'Expected a resource title'), url: text.optional() })
export type Resource = z.infer<typeof resourceSchema>

export const learningPlanSchema = z.object({
  id,
  projectId: id,
  title: z.string().min(1),
  description: text.optional(),
  createdAt: isoUtc,
  updatedAt: isoUtc,
})
export type LearningPlan = z.infer<typeof learningPlanSchema>

export const lessonSchema = z.object({
  id,
  projectId: id,
  planId: id,
  order: z.number().default(0),
  title: z.string().trim().min(1, 'Expected a lesson title'),
  topics: strings,
  status: z.enum(LESSON_STATUSES).default('not_started'),
  resources: z.array(resourceSchema).default([]),
  exercises: strings,
  notes: text.optional(),
  confidence: z.number().int().min(1).max(5).nullish(),
  estimatedMinutes: z.number().int().min(0).nullish(),
  createdAt: isoUtc,
  updatedAt: isoUtc,
})
export type Lesson = z.infer<typeof lessonSchema>

export const sessionSchema = z.object({
  id,
  projectId: id,
  lessonId: id,
  startedAt: isoUtc,
  endedAt: isoUtc.nullish(),
  goal: text.optional(),
  summary: text.optional(),
  confidenceAfter: z.number().int().min(1).max(5).nullish(),
  outcome: z.enum(['complete', 'needs_review', 'in_progress']).nullish(),
})
export type LearningSession = z.infer<typeof sessionSchema>

/* ---------- notes ---------- */
export const noteSchema = z.object({
  id,
  projectId: id,
  title: z.string().trim().min(1, 'Expected a note title'),
  body: z.string().min(1, 'Expected a note body'),
  type: z.enum(NOTE_TYPES).default('general'),
  tags: strings,
  links: strings,
  taskId: id.nullish(),
  lessonId: id.nullish(),
  milestoneId: id.nullish(),
  releaseId: id.nullish(),
  createdAt: isoUtc,
  updatedAt: isoUtc,
})
export type Note = z.infer<typeof noteSchema>

/* ---------- releases ---------- */
export const checklistItemSchema = z.object({ id, text: z.string(), done: z.boolean().default(false) })
export type ChecklistItem = z.infer<typeof checklistItemSchema>

export const releaseSchema = z.object({
  id,
  projectId: id,
  version: z.string().trim().min(1, 'Expected a version such as 0.1.0'),
  name: text.optional(),
  description: text.optional(),
  status: z.enum(RELEASE_STATUSES).default('planned'),
  plannedDate: dateOnly.nullish(),
  releasedAt: isoUtc.nullish(),
  milestoneId: id.nullish(),
  checklist: z.array(checklistItemSchema).default([]),
  createdAt: isoUtc,
  updatedAt: isoUtc,
})
export type Release = z.infer<typeof releaseSchema>

export const prereleaseSchema = z.object({
  id,
  projectId: id,
  releaseId: id,
  kind: z.enum(PRERELEASE_KINDS),
  version: z.string().trim().min(1, 'Expected a version label such as 0.1.0-alpha.1'),
  status: z.enum(RELEASE_STATUSES).default('planned'),
  plannedDate: dateOnly.nullish(),
  releasedAt: isoUtc.nullish(),
  notes: text.optional(),
  checklist: z.array(checklistItemSchema).default([]),
  createdAt: isoUtc,
  updatedAt: isoUtc,
})
export type Prerelease = z.infer<typeof prereleaseSchema>

/* ---------- activity ---------- */
export const activitySchema = z.object({
  id,
  projectId: id,
  entityType: z.string(),
  entityId: z.string(),
  type: z.string(),
  at: isoUtc,
  data: z.record(z.string(), z.unknown()).optional(),
})
export type ActivityEvent = z.infer<typeof activitySchema>

/* ---------- cheat sheets ---------- */
export const cheatEntryInputSchema = z.object({
  id: id.optional(),
  name: z.string().min(1, 'Expected an entry name'),
  syntax: z.string().min(1, 'Expected the syntax or command'),
  short: z.string().default(''),
  description: z.string().default(''),
  category: z.string().default('General'),
  section: z.enum(['core', 'stdlib']).optional(),
  tags: strings,
  docsUrl: z.string().url('Expected a full https:// URL').optional(),
  dangerous: z.boolean().default(false),
  danger: text.optional(),
  examples: strings,
  mistakes: strings,
})
export const cheatEntrySchema = cheatEntryInputSchema.extend({
  id,
  packId: id,
  projectId: id.nullish(),
  custom: z.boolean().default(false),
  copyOf: id.nullish(),
})
export type CheatEntry = z.infer<typeof cheatEntrySchema>

export const PACK_TABS = ['pl', 'cli'] as const
export const PACK_LAYERS = ['language', 'library', 'framework', 'tool'] as const
export const packFileSchema = z.object({
  schemaVersion: z.literal(SCHEMA_VERSION),
  id,
  tab: z.enum(PACK_TABS),
  name: z.string().min(1, 'Expected a pack name'),
  language: text.optional(),
  layer: z.enum(PACK_LAYERS),
  version: z.number().int().default(1),
  description: text.optional(),
  entries: z.array(cheatEntryInputSchema).min(1, 'A pack needs at least one entry'),
})
export type PackFile = z.infer<typeof packFileSchema>

export interface CheatPack {
  id: string
  tab: (typeof PACK_TABS)[number]
  name: string
  language?: string
  layer: (typeof PACK_LAYERS)[number]
  version: number
  description?: string
  premade: boolean
}

/* ---------- project bundle & backup ---------- */
export const projectBundleSchema = z.object({
  project: projectSchema,
  tasks: z.array(taskSchema).default([]),
  roadmaps: z.array(roadmapSchema).default([]),
  milestones: z.array(milestoneSchema).default([]),
  learningPlans: z.array(learningPlanSchema).default([]),
  lessons: z.array(lessonSchema).default([]),
  sessions: z.array(sessionSchema).default([]),
  notes: z.array(noteSchema).default([]),
  releases: z.array(releaseSchema).default([]),
  prereleases: z.array(prereleaseSchema).default([]),
  activity: z.array(activitySchema).default([]),
  customEntries: z.array(cheatEntrySchema).default([]),
})
export type ProjectBundle = z.infer<typeof projectBundleSchema>

export const backupSchema = z.object({
  app: z.literal(APP_ID),
  schemaVersion: z.literal(SCHEMA_VERSION),
  kind: z.enum(['backup', 'project']),
  exportedAt: isoUtc,
  projects: z.array(projectBundleSchema).default([]),
  packs: z.array(packFileSchema).default([]),
  globalFavoriteEntryIds: strings,
})
export type BackupFile = z.infer<typeof backupSchema>

/* ---------- roadmap file ---------- */
export const roadmapTaskInputSchema = z.object({
  id,
  title: z.string().trim().min(1, 'Expected a task title'),
  description: text.optional(),
  status: z.enum(TASK_STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  dueDate: dateOnly.nullish(),
  tags: z.array(z.string()).optional(),
  note: text.optional(),
  blocked: z.boolean().optional(),
  blockedReason: text.optional(),
})
export type RoadmapTaskInput = z.infer<typeof roadmapTaskInputSchema>

export const roadmapFileSchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    roadmap: z.object({ title: z.string().min(1, 'Expected a roadmap title'), description: text.optional() }),
    milestones: z
      .array(
        z.object({
          id,
          title: z.string().trim().min(1, 'Expected a milestone title'),
          description: text.optional(),
          targetDate: dateOnly.nullish(),
          tasks: z.array(roadmapTaskInputSchema).default([]),
        }),
      )
      .default([]),
  })
  .superRefine((file, ctx) => {
    const seenMs = new Set<string>()
    const seenTask = new Set<string>()
    file.milestones.forEach((m, mi) => {
      if (seenMs.has(m.id)) ctx.addIssue({ code: 'custom', path: ['milestones', mi, 'id'], message: `Duplicate milestone ID "${m.id}". Each milestone ID must be unique in the file.` })
      seenMs.add(m.id)
      m.tasks.forEach((t, ti) => {
        if (seenTask.has(t.id)) ctx.addIssue({ code: 'custom', path: ['milestones', mi, 'tasks', ti, 'id'], message: `Duplicate task ID "${t.id}". Each task ID must be unique in the file.` })
        seenTask.add(t.id)
      })
    })
  })
export type RoadmapFile = z.infer<typeof roadmapFileSchema>

/* ---------- learning plan file ---------- */
export const lessonInputSchema = z.object({
  id,
  title: z.string().trim().min(1, 'Expected a lesson title'),
  topics: strings,
  status: z.enum(LESSON_STATUSES).optional(),
  resources: z.array(resourceSchema).default([]),
  exercises: strings,
  notes: text.optional(),
  confidence: z.number().int().min(1).max(5).nullish(),
  estimatedMinutes: z.number().int().min(0).nullish(),
  linkedTaskIds: strings,
})
export const learningPlanFileSchema = z
  .object({
    schemaVersion: z.literal(SCHEMA_VERSION),
    plan: z.object({ title: z.string().min(1, 'Expected a plan title'), description: text.optional() }),
    lessons: z.array(lessonInputSchema).default([]),
  })
  .superRefine((file, ctx) => {
    const seen = new Set<string>()
    file.lessons.forEach((l, i) => {
      if (seen.has(l.id)) ctx.addIssue({ code: 'custom', path: ['lessons', i, 'id'], message: `Duplicate lesson ID "${l.id}". Each lesson ID must be unique in the file.` })
      seen.add(l.id)
    })
  })
export type LearningPlanFile = z.infer<typeof learningPlanFileSchema>
