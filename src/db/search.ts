import { db } from './db'

export type HitKind = 'project' | 'task' | 'roadmap' | 'lesson' | 'note' | 'release' | 'cheat'
export interface SearchHit {
  kind: HitKind
  id: string
  title: string
  subtitle?: string
  href: string
}

const PER_KIND = 6
const has = (q: string, ...parts: Array<string | string[] | undefined | null>) =>
  parts.some((p) => (Array.isArray(p) ? p.join(' ') : (p ?? '')).toLowerCase().includes(q))

/** Global search over projects, tasks, roadmaps, lessons, notes, releases and cheat sheet entries. */
export async function searchAll(query: string): Promise<SearchHit[]> {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const [projects, tasks, roadmaps, milestones, lessons, notes, releases, prereleases, entries] = await Promise.all([
    db.projects.toArray(), db.tasks.toArray(), db.roadmaps.toArray(), db.milestones.toArray(), db.lessons.toArray(),
    db.notes.toArray(), db.releases.toArray(), db.prereleases.toArray(), db.cheatsheetEntries.toArray(),
  ])
  const name = new Map(projects.map((p) => [p.id, p.name]))
  const hits: SearchHit[] = []
  const push = (list: SearchHit[]) => hits.push(...list.slice(0, PER_KIND))

  push(projects.filter((p) => has(q, p.name, p.description, p.goal, p.technologies, p.languages)).map((p) => ({ kind: 'project', id: p.id, title: p.name, subtitle: p.description, href: `/p/${p.id}` })))
  push(tasks.filter((t) => has(q, t.title, t.description, t.tags)).map((t) => ({ kind: 'task', id: t.id, title: t.title, subtitle: name.get(t.projectId), href: `/p/${t.projectId}/tasks?task=${t.id}` })))
  push([
    ...roadmaps.filter((r) => has(q, r.title, r.description)).map((r) => ({ kind: 'roadmap' as const, id: r.id, title: r.title, subtitle: name.get(r.projectId), href: `/p/${r.projectId}/roadmap` })),
    ...milestones.filter((m) => has(q, m.title, m.description)).map((m) => ({ kind: 'roadmap' as const, id: m.id, title: m.title, subtitle: name.get(m.projectId), href: `/p/${m.projectId}/roadmap?milestone=${m.id}` })),
  ])
  push(lessons.filter((l) => has(q, l.title, l.topics, l.notes)).map((l) => ({ kind: 'lesson', id: l.id, title: l.title, subtitle: name.get(l.projectId), href: `/p/${l.projectId}/learning?lesson=${l.id}` })))
  push(notes.filter((n) => has(q, n.title, n.body, n.tags)).map((n) => ({ kind: 'note', id: n.id, title: n.title, subtitle: name.get(n.projectId), href: `/p/${n.projectId}/notes?note=${n.id}` })))
  push([
    ...releases.filter((r) => has(q, r.version, r.name, r.description)).map((r) => ({ kind: 'release' as const, id: r.id, title: `${r.version}${r.name ? ` · ${r.name}` : ''}`, subtitle: name.get(r.projectId), href: `/p/${r.projectId}/releases?release=${r.id}` })),
    ...prereleases.filter((r) => has(q, r.version, r.notes)).map((r) => ({ kind: 'release' as const, id: r.id, title: r.version, subtitle: name.get(r.projectId), href: `/p/${r.projectId}/releases?release=${r.releaseId}` })),
  ])
  push(entries.filter((e) => has(q, e.name, e.syntax, e.short, e.tags)).map((e) => ({ kind: 'cheat', id: e.id, title: e.name, subtitle: e.short || e.syntax, href: e.projectId ? `/p/${e.projectId}/cheatsheet?entry=${e.id}` : `/cheatsheet?entry=${encodeURIComponent(e.id)}` })))
  return hits
}
