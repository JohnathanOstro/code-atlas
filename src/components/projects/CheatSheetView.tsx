import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { AlertTriangle, BookMarked, ExternalLink, EyeOff, Pencil, Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, IconButton } from '@/components/ui/Button'
import { CodeBlock, EmptyState, Tabs, Warning } from '@/components/ui/Bits'
import { useToast } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { db } from '@/db/db'
import { copyEntryToProject, setEntryHidden, toggleFavorite } from '@/db/cheatsheet'
import type { CheatEntry, CheatPack, Project } from '@/domain/schemas'
import { cx } from '@/lib/utils'
import { CustomEntryDialog } from './CustomEntryDialog'

type Tab = 'pl' | 'cli'
interface Node { id: string; group: string; label: string; hint?: string; rank: number; count: number }

/** Shared by the global Cheat Sheet and every project's Cheat Sheet. Commands are only displayed and copied, never run. */
export function CheatSheetView({ project }: { project?: Project }) {
  const { t } = useTranslation()
  const toast = useToast()
  const packs = useLiveQuery(() => db.cheatsheetPacks.toArray(), [], [] as CheatPack[])
  const entries = useLiveQuery(() => db.cheatsheetEntries.toArray(), [], [] as CheatEntry[])
  const globalFavs = useLiveQuery(async () => ((await db.meta.get('favorites'))?.value as string[] | undefined) ?? [], [], [] as string[])
  const [sp, setSp] = useSearchParams()
  const [tab, setTab] = useState<Tab>('pl')
  const [node, setNode] = useState('')
  const [sideQ, setSideQ] = useState('')
  const [q, setQ] = useState('')
  const [favOnly, setFavOnly] = useState(false)
  const [more, setMore] = useState(false)
  const [editing, setEditing] = useState<CheatEntry | null>(null)

  const packById = useMemo(() => new Map(packs.map((p) => [p.id, p])), [packs])
  const favs = useMemo(() => new Set(project ? project.favoriteEntryIds : globalFavs), [project, globalFavs])
  const hidden = useMemo(() => new Set(project?.hiddenEntryIds ?? []), [project])

  const scoped = useMemo(
    () => entries.filter((e) => (project ? (e.projectId === project.id || (!e.projectId && project.packIds.includes(e.packId))) && !hidden.has(e.id) : !e.projectId)),
    [entries, project, hidden],
  )
  const tabEntries = scoped.filter((e) => packById.get(e.packId)?.tab === tab)

  const nodes = useMemo(() => {
    const m = new Map<string, Node>()
    const layerRank = { language: 0, library: 2, framework: 3, tool: 0 } as const
    for (const e of tabEntries) {
      const p = packById.get(e.packId)
      if (!p) continue
      const section = p.layer === 'language' && e.section ? e.section : ''
      const id = `${p.id}|${section}`
      const cur = m.get(id)
      if (cur) cur.count++
      else {
        const custom = p.id.startsWith('custom-')
        m.set(id, {
          id, count: 1,
          group: custom ? t('cheat.customEntries') : tab === 'pl' ? (p.language ?? p.name) : t('cheat.tools'),
          label: section ? t(`cheat.section.${section}`) : p.name,
          hint: p.layer === 'library' || p.layer === 'framework' ? t(`cheat.layer.${p.layer}`) : undefined,
          rank: section === 'stdlib' ? 1 : layerRank[p.layer],
        })
      }
    }
    const s = sideQ.trim().toLowerCase()
    return [...m.values()].filter((n) => !s || `${n.group} ${n.label}`.toLowerCase().includes(s)).sort((a, b) => a.group.localeCompare(b.group) || a.rank - b.rank || a.label.localeCompare(b.label))
  }, [tabEntries, packById, sideQ, tab, t])
  const groups = [...new Set(nodes.map((n) => n.group))]

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return tabEntries.filter((e) => {
      if (node) {
        const p = packById.get(e.packId)
        const section = p?.layer === 'language' && e.section ? e.section : ''
        if (`${e.packId}|${section}` !== node) return false
      }
      if (favOnly && !favs.has(e.id)) return false
      return !s || `${e.name} ${e.syntax} ${e.short} ${e.description} ${e.tags.join(' ')}`.toLowerCase().includes(s)
    })
  }, [tabEntries, node, q, favOnly, favs, packById])
  const categories = [...new Set(shown.map((e) => e.category))]

  const openId = sp.get('entry')
  const open = entries.find((e) => e.id === openId)
  const select = (id: string | null) => setSp((p) => { const n = new URLSearchParams(p); if (id) n.set('entry', id); else n.delete('entry'); return n }, { replace: true })
  const isFav = (e: CheatEntry) => favs.has(e.id)

  return (
    <div className="space-y-4">
      <Tabs label={t('nav.cheatSheet')} value={tab} onChange={(v) => { setTab(v); setNode('') }} items={[{ id: 'pl', label: t('cheat.tab.pl') }, { id: 'cli', label: t('cheat.tab.cli') }]} />
      <div className="grid grid-cols-[260px_1fr] gap-4">
        <aside className="panel space-y-3 self-start p-3" aria-label={t('cheat.sidebar')}>
          <input type="search" className="input" aria-label={t('cheat.searchSidebar')} placeholder={t('cheat.searchSidebar')} value={sideQ} onChange={(e) => setSideQ(e.target.value)} />
          <button type="button" className={cx('row w-full text-start', !node && 'font-medium')} data-active={!node} onClick={() => setNode('')}>{t('cheat.all')}<span className="chip ms-auto">{tabEntries.length}</span></button>
          {groups.map((g) => (
            <div key={g}>
              <p className="small muted px-2 pb-1">{g}</p>
              {nodes.filter((n) => n.group === g).map((n) => (
                <button key={n.id} type="button" className="row w-full text-start" data-active={node === n.id} onClick={() => setNode(n.id)}>
                  <span className="min-w-0 flex-1 truncate">{n.label}</span>
                  {n.hint && <span className="small muted">{n.hint}</span>}
                  <span className="chip">{n.count}</span>
                </button>
              ))}
            </div>
          ))}
        </aside>

        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <input type="search" className="input max-w-sm" aria-label={t('cheat.searchEntries')} placeholder={t('cheat.searchEntries')} value={q} onChange={(e) => setQ(e.target.value)} />
            <button type="button" aria-pressed={favOnly} className={cx('chip h-9 cursor-pointer px-3', favOnly && 'chip-info')} onClick={() => setFavOnly((v) => !v)}><Star size={14} aria-hidden />{t('cheat.favorites')}</button>
          </div>
          {shown.length ? categories.map((c) => (
            <section key={c} aria-label={c}>
              <h3 className="muted mb-1 mt-2">{c}</h3>
              <ul className="space-y-1.5">
                {shown.filter((e) => e.category === c).map((e) => (
                  <li key={e.id} className="card flex items-center gap-3 py-2">
                    <button type="button" className="min-w-0 flex-1 text-start" onClick={() => { setMore(false); select(e.id) }}>
                      <span className="flex items-center gap-2"><span className="font-medium">{e.name}</span>
                        {e.dangerous && <span className="chip chip-danger"><AlertTriangle size={12} aria-hidden />{t('cheat.dangerous')}</span>}
                        {e.custom && <span className="chip">{t('cheat.custom')}</span>}</span>
                      <code className="block truncate muted" dir="ltr">{e.syntax.split('\n')[0]}</code>
                      <span className="small muted block">{e.short}</span>
                    </button>
                    <span className="hidden shrink-0 gap-1 xl:flex">{e.tags.slice(0, 2).map((x) => <span key={x} className="chip" dir="ltr">#{x}</span>)}</span>
                    <IconButton size="sm" label={isFav(e) ? t('cheat.unfavorite') : t('cheat.favorite')} aria-pressed={isFav(e)} onClick={() => toggleFavorite(e.id, project?.id)}>
                      <Star size={18} aria-hidden fill={isFav(e) ? 'currentColor' : 'none'} />
                    </IconButton>
                  </li>
                ))}
              </ul>
            </section>
          )) : <div className="panel"><EmptyState icon={BookMarked} title={project && !project.packIds.length && !tabEntries.length ? t('cheat.noPacks') : t('cheat.noEntries')} /></div>}
        </div>
      </div>

      <Modal open={!!open} onClose={() => select(null)} wide title={open?.name ?? ''} footer={<Button onClick={() => select(null)}>{t('common.close')}</Button>}>
        {open && (
          <div className="space-y-3 pt-2">
            <CodeBlock text={open.syntax} />
            {open.description && <p>{open.description}</p>}
            {open.dangerous && <Warning><strong>{t('cheat.dangerous')}</strong>: {open.danger}</Warning>}
            <div className="flex flex-wrap items-center gap-1.5">{open.tags.map((x) => <span key={x} className="chip" dir="ltr">#{x}</span>)}</div>
            {open.docsUrl && <a href={open.docsUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1"><ExternalLink size={14} aria-hidden />{t('cheat.officialDocs')}</a>}
            {(open.examples.length > 0 || open.mistakes.length > 0) && (
              <div>
                <Button size="sm" aria-expanded={more} onClick={() => setMore((v) => !v)}>{more ? t('common.less') : t('common.more')}</Button>
                {more && (
                  <div className="mt-3 space-y-3">
                    {open.examples.length > 0 && <section><h3 className="mb-1">{t('cheat.examples')}</h3><div className="space-y-2">{open.examples.map((x, i) => <CodeBlock key={i} text={x} />)}</div></section>}
                    {open.mistakes.length > 0 && <section><h3 className="mb-1">{t('cheat.mistakes')}</h3><ul className="list-disc space-y-1 ps-5">{open.mistakes.map((x, i) => <li key={i}>{x}</li>)}</ul></section>}
                  </div>
                )}
              </div>
            )}
            <div className="flex flex-wrap gap-2 border-t pt-3">
              <Button onClick={() => toggleFavorite(open.id, project?.id)}><Star size={16} aria-hidden fill={isFav(open) ? 'currentColor' : 'none'} />{isFav(open) ? t('cheat.unfavorite') : t('cheat.favorite')}</Button>
              {project && !open.custom && (
                <Button onClick={async () => { const c = await copyEntryToProject(open.id, project.id); toast(t('cheat.copyCreated')); select(null); setEditing(c) }}><Pencil size={16} aria-hidden />{t('cheat.createCopy')}</Button>
              )}
              {project && open.custom && <Button onClick={() => { select(null); setEditing(open) }}><Pencil size={16} aria-hidden />{t('common.edit')}</Button>}
              {project && (
                <Button variant="ghost" onClick={async () => { await setEntryHidden(project.id, open.id, true); select(null); toast(t('cheat.hidden'), { action: { label: t('common.undo'), onClick: () => void setEntryHidden(project.id, open.id, false) } }) }}><EyeOff size={16} aria-hidden />{t('cheat.hide')}</Button>
              )}
            </div>
          </div>
        )}
      </Modal>
      {project && <CustomEntryDialog projectId={project.id} value={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}
