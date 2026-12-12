import roadmapSchema from '../../schemas/roadmap.schema.json?raw'
import learningSchema from '../../schemas/learning-plan.schema.json?raw'
import backupSchema from '../../schemas/backup.schema.json?raw'
import packSchema from '../../schemas/cheatsheet-pack.schema.json?raw'
import roadmapTemplate from '../../templates/roadmap.template.json?raw'
import learningTemplate from '../../templates/learning-plan.template.json?raw'
import roadmapGuide from '../../docs/ROADMAP_FORMAT.md?raw'
import learningGuide from '../../docs/LEARNING_PLAN_FORMAT.md?raw'

export type FormatKind = 'roadmap' | 'learning'

export const ROADMAP_PROMPT = `You are helping me plan a software project. Produce ONLY one valid JSON document: no Markdown fences, no comments, no text before or after it.

Rules:
- Top level: "schemaVersion" (always 1), "roadmap" ({ "title", optional "description" }) and "milestones".
- Each milestone: unique "id" (a short stable string such as "ms-setup"), "title", optional "description", optional "targetDate", and "tasks".
- Each task: unique "id" (for example "t-repo-setup"), "title", and optionally "description", "status", "priority", "dueDate", "tags", "note".
- IDs must be unique across the whole file and must not change if I ask you to update the roadmap later.
- "status" is one of: "todo", "in_progress", "completed". Use "todo" unless I say otherwise.
- "priority" is one of: "low", "normal", "high", "critical".
- Dates ("targetDate", "dueDate") are date-only strings in YYYY-MM-DD format. No time and no timezone.
- "tags" is an array of short lowercase strings.
- Plan 4 to 6 milestones with 3 to 6 concrete, small tasks each.

My project: <describe your project, its goal, languages and tools here>

Example of the expected shape:
${roadmapTemplate}`

export const LEARNING_PROMPT = `You are helping me plan what I need to study for a software project. Produce ONLY one valid JSON document: no Markdown fences, no comments, no text before or after it.

Rules:
- Top level: "schemaVersion" (always 1), "plan" ({ "title", optional "description" }) and "lessons".
- Each lesson: unique "id" (for example "l-binary-basics"), "title", and optionally "topics" (array of strings), "resources" (array of { "title", optional "url" }), "exercises" (array of strings), "estimatedMinutes" (whole number), "status", "notes", "confidence" (1 to 5) and "linkedTaskIds".
- "status" is one of: "not_started", "in_progress", "complete", "needs_review". Use "not_started" unless I say otherwise.
- Order lessons from first to last; keep them small enough to finish in one or two sittings.
- IDs must be unique and stable.

My project: <describe your project, what you already know and what you need to learn>

Example of the expected shape:
${learningTemplate}`

export const FORMATS = {
  roadmap: {
    schema: { name: 'roadmap.schema.json', text: roadmapSchema, mime: 'application/json' },
    template: { name: 'roadmap.template.json', text: roadmapTemplate, mime: 'application/json' },
    guide: { name: 'ROADMAP_FORMAT.md', text: roadmapGuide, mime: 'text/markdown' },
    prompt: ROADMAP_PROMPT,
  },
  learning: {
    schema: { name: 'learning-plan.schema.json', text: learningSchema, mime: 'application/json' },
    template: { name: 'learning-plan.template.json', text: learningTemplate, mime: 'application/json' },
    guide: { name: 'LEARNING_PLAN_FORMAT.md', text: learningGuide, mime: 'text/markdown' },
    prompt: LEARNING_PROMPT,
  },
} as const

export const EXTRA_SCHEMAS = {
  backup: { name: 'backup.schema.json', text: backupSchema, mime: 'application/json' },
  pack: { name: 'cheatsheet-pack.schema.json', text: packSchema, mime: 'application/json' },
} as const
