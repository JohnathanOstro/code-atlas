import { describe, expect, it } from 'vitest'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { PREMADE_PACKS } from '@/db/cheatsheet'
import { ROADMAP_TEMPLATES, templateToFile } from '@/content/roadmapTemplates'
import { backupSchema, learningPlanFileSchema, packFileSchema, roadmapFileSchema } from '@/domain/schemas'

const root = process.cwd()
const read = (p: string) => JSON.parse(readFileSync(join(root, p), 'utf8'))

describe('shipped schemas, templates and packs', () => {
  it('the template files validate against their own schemas', () => {
    expect(roadmapFileSchema.safeParse(read('templates/roadmap.template.json')).success).toBe(true)
    expect(learningPlanFileSchema.safeParse(read('templates/learning-plan.template.json')).success).toBe(true)
  })
  it('all required schema files exist and are valid JSON Schema documents', () => {
    for (const f of ['roadmap', 'learning-plan', 'backup', 'cheatsheet-pack']) {
      const s = read(`schemas/${f}.schema.json`)
      expect(s.$schema).toMatch(/json-schema/)
      expect(s.title).toBeTruthy()
    }
    expect(Object.keys(read('schemas/roadmap.schema.json').properties)).toEqual(['schemaVersion', 'roadmap', 'milestones'])
  })
  it('premade packs are valid, unique and include Python, Pillow, pytest and Git', () => {
    const ids = PREMADE_PACKS.map((p) => p.id)
    expect(ids).toEqual(expect.arrayContaining(['python', 'pillow', 'pytest', 'git']))
    expect(new Set(ids).size).toBe(ids.length)
    for (const p of PREMADE_PACKS) expect(packFileSchema.safeParse(p).success).toBe(true)
    const git = PREMADE_PACKS.find((p) => p.id === 'git')!
    expect(git.entries.filter((e) => e.dangerous).every((e) => !!e.danger)).toBe(true)
  })
  it('roadmap templates produce valid files with fresh IDs each time', () => {
    for (const t of ROADMAP_TEMPLATES) {
      const a = templateToFile(t)
      const b = templateToFile(t)
      expect(roadmapFileSchema.safeParse(a).success).toBe(true)
      expect(a.milestones[0].id).not.toBe(b.milestones[0].id)
    }
  })
  it('an empty backup validates', () => {
    expect(backupSchema.safeParse({ app: 'code-atlas', schemaVersion: 1, kind: 'backup', exportedAt: new Date().toISOString() }).success).toBe(true)
  })
  it('keeps the local demo data out of tracked folders', () => {
    const gitignore = readFileSync(join(root, '.gitignore'), 'utf8')
    for (const line of ['.local-seed/', 'demo-data/', '*.local.json', 'backups/', 'exports/']) expect(gitignore).toContain(line)
    const tracked = ['src', 'public', 'templates', 'schemas', 'docs'].flatMap((d) => readdirSync(join(root, d), { recursive: true }).map(String))
    expect(tracked.filter((f) => /steg/i.test(f))).toEqual([])
  })
})
