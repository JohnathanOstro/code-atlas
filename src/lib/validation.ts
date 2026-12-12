import type { ZodError, ZodTypeAny, z } from 'zod'

export type Result<T> = { ok: true; value: T; warnings: string[] } | { ok: false; errors: string[] }

const asRecord = (v: unknown): Record<string, unknown> | undefined =>
  v && typeof v === 'object' ? (v as Record<string, unknown>) : undefined

/** Turn a Zod path into a readable location such as `milestones[1] ("Setup").tasks[0].dueDate`. */
export function describePath(raw: unknown, path: ReadonlyArray<PropertyKey>): string {
  let cur: unknown = raw
  let out = ''
  for (const key of path) {
    out += typeof key === 'number' ? `[${key}]` : `${out ? '.' : ''}${String(key)}`
    cur = (cur as Record<PropertyKey, unknown> | undefined)?.[key]
    const rec = asRecord(cur)
    if (typeof key === 'number' && rec) {
      const label = rec.title ?? rec.name ?? rec.version ?? rec.id
      if (typeof label === 'string' || typeof label === 'number') out += ` ("${String(label).slice(0, 40)}")`
    }
  }
  return out || '(file)'
}

export function formatIssues(err: ZodError, raw: unknown, limit = 40): string[] {
  const lines = [...new Set(err.issues.map((i) => `${describePath(raw, i.path)}: ${i.message}`))].slice(0, limit)
  if (err.issues.length > limit) lines.push(`…and ${err.issues.length - limit} more problems.`)
  return lines
}

export function parseJsonText(text: string): Result<unknown> {
  try {
    return { ok: true, value: JSON.parse(text), warnings: [] }
  } catch (e) {
    return { ok: false, errors: [`The file is not valid JSON: ${(e as Error).message}`] }
  }
}

export function validate<S extends ZodTypeAny>(schema: S, raw: unknown): Result<z.output<S>> {
  const r = schema.safeParse(raw)
  if (r.success) return { ok: true, value: r.data, warnings: [] }
  return { ok: false, errors: formatIssues(r.error, raw) }
}
