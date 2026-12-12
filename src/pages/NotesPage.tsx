import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { NotebookPen, Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NoteDialog } from '@/components/projects/NoteDialog'
import { useProjectCtx } from '@/components/projects/ProjectContext'
import { Button } from '@/components/ui/Button'
import { EmptyState, Field, TagChips } from '@/components/ui/Bits'
import { useToast } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { updateNote } from '@/db/notes'
import { restoreFromTrash, trashNote } from '@/db/trash'
import { NOTE_TYPES, type Note, type NoteType } from '@/domain/schemas'
import { formatLocalDate } from '@/lib/dates'
import { useLessons, useMilestones, useNotes, useReleases, useTasks } from '@/lib/hooks'
import { isHttpUrl, splitLines, splitList, uniq } from '@/lib/utils'

/** Edits are saved locally and automatically a moment after typing stops (or when the panel closes). */
function NoteEditor({ note, projectId, onClose }: { note: Note; projectId: string; onClose: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const tasks = useTasks(projectId)
  const lessons = useLessons(projectId)
  const milestones = useMilestones(projectId)
  const releases = useReleases(projectId)
  const init = { title: note.title, body: note.body, type: note.type as NoteType, tags: note.tags.join(', '), links: note.links.join('\n'), taskId: note.taskId ?? '', lessonId: note.lessonId ?? '', milestoneId: note.milestoneId ?? '', releaseId: note.releaseId ?? '' }
  const [f, setF] = useState(init)
  const [state, setState] = useState<'saved' | 'saving' | 'invalid'>('saved')
  const saved = useRef(JSON.stringify(init))
  const latest = useRef(f)
  latest.current = f
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }))

  const valid = (x: typeof f) => x.title.trim() && x.body.trim() && splitLines(x.links).every(isHttpUrl)
  const save = async (x: typeof f) => {
    saved.current = JSON.stringify(x)
    await updateNote(note.id, { title: x.title.trim(), body: x.body, type: x.type, tags: splitList(x.tags), links: splitLines(x.links), taskId: x.taskId || null, lessonId: x.lessonId || null, milestoneId: x.milestoneId || null, releaseId: x.releaseId || null })
  }

  useEffect(() => {
    if (JSON.stringify(f) === saved.current) return
    if (!valid(f)) return setState('invalid')
    setState('saving')
    const timer = setTimeout(() => save(f).then(() => setState('saved')), 600)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [f])
  useEffect(() => () => {
    if (JSON.stringify(latest.current) !== saved.current && valid(latest.current)) void save(latest.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function remove() {
    saved.current = JSON.stringify(latest.current) // nothing to flush for a deleted note
    const id = await trashNote(note.id)
    onClose()
    toast(t('notes.movedToTrash'), { action: { label: t('common.undo'), onClick: () => void restoreFromTrash(id) } })
  }
  const badLink = splitLines(f.links).find((l) => !isHttpUrl(l))
  return (
    <div className="space-y-3 pt-2">
      <p className="small muted" role="status" aria-live="polite">{state === 'saved' ? t('notes.saved') : state === 'saving' ? t('notes.saving') : t('notes.notSaved')}</p>
      <Field label={t('common.title')} error={!f.title.trim() ? t('common.required') : undefined}><input className="input" value={f.title} onChange={(e) => set('title', e.target.value)} /></Field>
      <Field label={t('common.type')}>
        <select className="input" value={f.type} onChange={(e) => set('type', e.target.value as NoteType)}>{NOTE_TYPES.map((n) => <option key={n} value={n}>{t(`noteType.${n}`)}</option>)}</select>
      </Field>
      <Field label={t('notes.body')} error={!f.body.trim() ? t('common.required') : undefined}><textarea className="input" style={{ minHeight: 200 }} value={f.body} onChange={(e) => set('body', e.target.value)} /></Field>
      <Field label={t('common.tags')} hint={t('common.commaSeparated')}><input className="input" value={f.tags} onChange={(e) => set('tags', e.target.value)} /></Field>
      <Field label={t('notes.links')} hint={t('task.linksHint')} error={badLink ? t('task.badLink', { url: badLink }) : undefined}><textarea className="input code" dir="ltr" value={f.links} onChange={(e) => set('links', e.target.value)} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('notes.linkTask')}><select className="input" value={f.taskId} onChange={(e) => set('taskId', e.target.value)}><option value="">{t('common.none')}</option>{tasks.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></Field>
        <Field label={t('task.lesson')}><select className="input" value={f.lessonId} onChange={(e) => set('lessonId', e.target.value)}><option value="">{t('common.none')}</option>{lessons.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></Field>
        <Field label={t('task.milestone')}><select className="input" value={f.milestoneId} onChange={(e) => set('milestoneId', e.target.value)}><option value="">{t('common.none')}</option>{milestones.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></Field>
        <Field label={t('task.release')}><select className="input" value={f.releaseId} onChange={(e) => set('releaseId', e.target.value)}><option value="">{t('common.none')}</option>{releases.map((x) => <option key={x.id} value={x.id}>{x.version}</option>)}</select></Field>
      </div>
      <Button variant="ghost" onClick={remove}><Trash2 size={16} aria-hidden />{t('notes.moveToTrash')}</Button>
    </div>
  )
}

export default function NotesPage() {
  const { t } = useTranslation()
  const { project } = useProjectCtx()
  const notes = useNotes(project.id)
  const [sp, setSp] = useSearchParams()
  const [q, setQ] = useState('')
  const [type, setType] = useState('')
  const [tag, setTag] = useState('')
  const [sort, setSort] = useState<'updated' | 'created'>('updated')
  const [creating, setCreating] = useState(false)
  const openId = sp.get('note')
  const open = notes.find((n) => n.id === openId)
  const select = (id: string | null) => setSp((p) => { const n = new URLSearchParams(p); if (id) n.set('note', id); else n.delete('note'); return n })

  const tags = useMemo(() => uniq(notes.flatMap((n) => n.tags)).sort(), [notes])
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return notes
      .filter((n) => (!type || n.type === type) && (!tag || n.tags.includes(tag)) && (!s || `${n.title} ${n.body} ${n.tags.join(' ')}`.toLowerCase().includes(s)))
      .sort((a, b) => (sort === 'updated' ? b.updatedAt.localeCompare(a.updatedAt) : b.createdAt.localeCompare(a.createdAt)))
  }, [notes, q, type, tag, sort])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input type="search" className="input max-w-xs" aria-label={t('notes.search')} placeholder={t('notes.search')} value={q} onChange={(e) => setQ(e.target.value)} />
        <select className="input w-48" aria-label={t('common.type')} value={type} onChange={(e) => setType(e.target.value)}><option value="">{t('notes.allTypes')}</option>{NOTE_TYPES.map((n) => <option key={n} value={n}>{t(`noteType.${n}`)}</option>)}</select>
        <select className="input w-40" aria-label={t('common.tags')} value={tag} onChange={(e) => setTag(e.target.value)}><option value="">{t('notes.allTags')}</option>{tags.map((x) => <option key={x} value={x}>{x}</option>)}</select>
        <select className="input w-44" aria-label={t('tasks.sort')} value={sort} onChange={(e) => setSort(e.target.value as 'updated' | 'created')}><option value="updated">{t('notes.sort.updated')}</option><option value="created">{t('notes.sort.created')}</option></select>
        <Button variant="primary" className="ms-auto" onClick={() => setCreating(true)}><Plus size={18} aria-hidden />{t('notes.create')}</Button>
      </div>
      {shown.length ? (
        <div className="grid grid-cols-3 gap-4">
          {shown.map((n) => (
            <button key={n.id} type="button" className="card flex flex-col items-start gap-2 text-start" onClick={() => select(n.id)}>
              <span className="chip">{t(`noteType.${n.type}`)}</span>
              <h3 className="line-clamp-2">{n.title}</h3>
              <p className="muted line-clamp-3">{n.body}</p>
              <div className="flex flex-wrap gap-1.5"><TagChips tags={n.tags} max={3} /></div>
              <div className="small muted mt-auto flex w-full justify-between pt-1">
                <span>{t('notes.linkCount', { count: n.links.length })}</span>
                <span className="tabular-nums" dir="ltr">{formatLocalDate(n.updatedAt)}</span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="panel"><EmptyState icon={NotebookPen} title={notes.length ? t('notes.noMatch') : t('notes.empty')} action={<Button variant="primary" onClick={() => setCreating(true)}>{t('notes.create')}</Button>} /></div>
      )}
      <Modal open={!!open} onClose={() => select(null)} variant="side" title={t('notes.edit')} footer={<Button onClick={() => select(null)}>{t('common.close')}</Button>}>
        {open && <NoteEditor key={open.id} note={open} projectId={project.id} onClose={() => select(null)} />}
      </Modal>
      <NoteDialog open={creating} projectId={project.id} onClose={() => setCreating(false)} onCreated={(n) => select(n.id)} />
    </div>
  )
}
