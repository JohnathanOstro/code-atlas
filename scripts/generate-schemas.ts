/**
 * Regenerates the JSON Schema files in /schemas from the Zod schemas the app validates with,
 * so documentation and runtime validation cannot drift apart.   Run: npm run schemas
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { z } from 'zod'
import { backupSchema, learningPlanFileSchema, packFileSchema, roadmapFileSchema } from '../src/domain/schemas'

const OUT = new URL('../schemas/', import.meta.url)
mkdirSync(OUT, { recursive: true })

function emit(file: string, title: string, description: string, schema: z.ZodType) {
  const json = z.toJSONSchema(schema, { io: 'input', target: 'draft-7', unrepresentable: 'any' }) as Record<string, unknown>
  const { $schema: _ignored, ...rest } = json
  void _ignored
  const out = {
    $schema: 'http://json-schema.org/draft-07/schema#',
    $id: `https://github.com/JohnathanOstro/code-atlas/blob/main/schemas/${file}`,
    title,
    description,
    ...rest,
  }
  writeFileSync(new URL(file, OUT), JSON.stringify(out, null, 2) + '\n')
  console.log('wrote schemas/' + file)
}

emit('roadmap.schema.json', 'Code Atlas roadmap', 'A roadmap with milestones and tasks. Dates are date-only (YYYY-MM-DD).', roadmapFileSchema)
emit('learning-plan.schema.json', 'Code Atlas learning plan', 'A numbered list of lessons for study done outside the app.', learningPlanFileSchema)
emit('backup.schema.json', 'Code Atlas backup', 'A full backup or single-project export. Timestamps are ISO UTC; due, target and planned dates are date-only.', backupSchema)
emit('cheatsheet-pack.schema.json', 'Code Atlas cheat sheet pack', 'A cheat sheet pack: entries are displayed and copied, never executed.', packFileSchema)
