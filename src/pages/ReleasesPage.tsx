import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Pencil, Plus, Rocket, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { ChecklistEditor } from '@/components/projects/ChecklistEditor'
import { useProjectCtx } from '@/components/projects/ProjectContext'
import { Button, IconButton } from '@/components/ui/Button'
import { EmptyState, Field, ProgressBar } from '@/components/ui/Bits'
import { useConfirm, useToast } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { TaskRow } from '@/components/tasks/TaskParts'
import { addPrerelease, createRelease, deletePrerelease, deleteRelease, isVersionTaken, suggestPrereleaseVersion, updatePrerelease, updateRelease } from '@/db/releases'
import { updateTask } from '@/db/tasks'
import { checklistProgress, releaseCounts } from '@/domain/helpers'
import { PRERELEASE_KINDS, RELEASE_STATUSES, type ChecklistItem, type Prerelease, type PrereleaseKind, type Release, type ReleaseStatus } from '@/domain/schemas'
import { formatDateOnly, formatDateTime } from '@/lib/dates'
import { useMilestones, usePrereleases, useReleases, useTasks } from '@/lib/hooks'
import { cx, errorMessage } from '@/lib/utils'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/db'

const statusClass = (s: ReleaseStatus) => cx('chip', s === 'released' && 'chip-success', s === 'in_development' && 'chip-info', s === 'testing' && 'chip-warning', s === 'cancelled' && 'chip-low')

function ReleaseDialog({ projectId, open, onClose, onCreated }: { projectId: string; open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const milestones = useMilestones(projectId)
  const [f, setF] = useState({ version: '', name: '', description: '', plannedDate: '', milestoneId: '', status: 'planned' as ReleaseStatus })
  const [err, setErr] = useState('')
  useEffect(() => { if (open) { setF({ version: '', name: '', description: '', plannedDate: '', milestoneId: '', status: 'planned' }); setErr('') } }, [open])
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!f.version.trim()) return setErr(t('common.required'))
    if (await isVersionTaken(projectId, f.version)) return setErr(t('release.versionTaken'))
    try { const r = await createRelease(projectId, { ...f, plannedDate: f.plannedDate || null, milestoneId: f.milestoneId || null }); onClose(); onCreated(r.id) }
    catch (er) { toast(errorMessage(er), { kind: 'error' }) }
  }
  return (
    <Modal open={open} onClose={onClose} title={t('release.new')} footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" type="submit" form="release-form">{t('release.new')}</Button></>}>
      <form id="release-form" onSubmit={submit} className="grid grid-cols-2 gap-3 pt-2">
        <Field label={t('release.version')} error={err}><input className="input code" dir="ltr" placeholder="0.1.0" value={f.version} aria-invalid={!!err} onChange={(e) => setF({ ...f, version: e.target.value })} /></Field>
        <Field label={t('release.name')}><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label={t('common.description')} className="col-span-2"><textarea className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <Field label={`${t('release.plannedDate')}${f.plannedDate ? ` · ${formatDateOnly(f.plannedDate)}` : ''}`}><input type="date" className="input" value={f.plannedDate} onChange={(e) => setF({ ...f, plannedDate: e.target.value })} /></Field>
        <Field label={t('task.milestone')}><select className="input" value={f.milestoneId} onChange={(e) => setF({ ...f, milestoneId: e.target.value })}><option value="">{t('common.none')}</option>{milestones.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select></Field>
      </form>
    </Modal>
  )
}

function PrereleaseDialog({ release, siblings, value, copyDefault, onClose }: { release: Release; siblings: Prerelease[]; value: Prerelease | PrereleaseKind | null; copyDefault: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const isNew = typeof value === 'string'
  const [f, setF] = useState({ kind: 'alpha' as PrereleaseKind, version: '', status: 'planned' as ReleaseStatus, plannedDate: '', notes: '', copy: true })
  const [list, setList] = useState<ChecklistItem[]>([])
  const [err, setErr] = useState('')
  useEffect(() => {
    if (!value) return
    setErr('')
    if (typeof value === 'string') { setF({ kind: value, version: suggestPrereleaseVersion(release.version, value, siblings), status: 'planned', plannedDate: '', notes: '', copy: copyDefault }); setList([]) }
    else { setF({ kind: value.kind, version: value.version, status: value.status, plannedDate: value.plannedDate ?? '', notes: value.notes ?? '', copy: false }); setList(value.checklist) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!f.version.trim()) return setErr(t('common.required'))
    if (await isVersionTaken(release.projectId, f.version, typeof value === 'object' && value ? value.id : undefined)) return setErr(t('release.versionTaken'))
    try {
      if (isNew) await addPrerelease(release.id, { kind: f.kind, version: f.version, plannedDate: f.plannedDate || null, notes: f.notes, copyChecklist: f.copy })
      else if (value) await updatePrerelease(value.id, { kind: f.kind, version: f.version, status: f.status, plannedDate: f.plannedDate || null, notes: f.notes || undefined, checklist: list })
      onClose()
    } catch (er) { toast(errorMessage(er), { kind: 'error' }) }
  }
  return (
    <Modal open={!!value} onClose={onClose} wide title={isNew ? t('release.addPrerelease') : t('release.editPrerelease')} footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" type="submit" form="pre-form">{t('common.save')}</Button></>}>
      <form id="pre-form" onSubmit={submit} className="grid grid-cols-2 gap-3 pt-2">
        <Field label={t('common.type')}><select className="input" value={f.kind} onChange={(e) => { const k = e.target.value as PrereleaseKind; setF({ ...f, kind: k, version: isNew ? suggestPrereleaseVersion(release.version, k, siblings) : f.version }) }}>{PRERELEASE_KINDS.map((k) => <option key={k} value={k}>{t(`prerelease.${k}`)}</option>)}</select></Field>
        <Field label={t('release.versionLabel')} error={err}><input className="input code" dir="ltr" value={f.version} aria-invalid={!!err} onChange={(e) => setF({ ...f, version: e.target.value })} /></Field>
        {!isNew && <Field label={t('common.status')}><select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as ReleaseStatus })}>{RELEASE_STATUSES.map((s) => <option key={s} value={s}>{t(`releaseStatus.${s}`)}</option>)}</select></Field>}
        <Field label={`${t('release.plannedDate')}${f.plannedDate ? ` · ${formatDateOnly(f.plannedDate)}` : ''}`}><input type="date" className="input" value={f.plannedDate} onChange={(e) => setF({ ...f, plannedDate: e.target.value })} /></Field>
        <Field label={t('common.notes')} className="col-span-2"><textarea className="input" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
        {isNew ? <label className="check col-span-2"><input type="checkbox" checked={f.copy} onChange={(e) => setF({ ...f, copy: e.target.checked })} />{t('release.copyChecklist')}</label>
          : <div className="col-span-2"><span className="label">{t('release.checklist')}</span><ChecklistEditor items={list} onChange={setList} /></div>}
      </form>
    </Modal>
  )
}

function ReleasePanel({ id, projectId, onClose }: { id: string | null; projectId: string; onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const { project, openTask, openNewTask } = useProjectCtx()
  const release = useLiveQuery(async () => (id ? ((await db.releases.get(id)) ?? null) : undefined), [id])
  const pres = usePrereleases(projectId).filter((p) => p.releaseId === id).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const tasks = useTasks(projectId)
  const milestones = useMilestones(projectId)
  const [pre, setPre] = useState<Prerelease | PrereleaseKind | null>(null)
  const [f, setF] = useState<{ version: string; name: string; description: string; status: ReleaseStatus; plannedDate: string; milestoneId: string } | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => {
    if (release) setF({ version: release.version, name: release.name ?? '', description: release.description ?? '', status: release.status, plannedDate: release.plannedDate ?? '', milestoneId: release.milestoneId ?? '' })
    else setF(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [release?.id])
  useEffect(() => { if (id && release === null) onClose() }, [id, release, onClose])

  const linked = tasks.filter((x) => x.releaseId === id)
  const counts = releaseCounts(linked)
  const free = tasks.filter((x) => !x.releaseId)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!release || !f) return
    if (!f.version.trim()) return setErr(t('common.required'))
    if (await isVersionTaken(projectId, f.version, release.id)) return setErr(t('release.versionTaken'))
    setErr('')
    try { await updateRelease(release.id, { version: f.version, name: f.name || undefined, description: f.description || undefined, status: f.status, plannedDate: f.plannedDate || null, milestoneId: f.milestoneId || null }); toast(t('common.saved'), { kind: 'success' }) }
    catch (er) { toast(errorMessage(er), { kind: 'error' }) }
  }

  return (
    <Modal open={!!id} onClose={onClose} variant="side" title={release ? `${t('release.title')} ${release.version}` : t('release.title')} footer={<><Button onClick={onClose}>{t('common.close')}</Button><Button variant="primary" type="submit" form="release-edit" disabled={!release}>{t('common.save')}</Button></>}>
      {release && f && (
        <div className="space-y-5 pt-2">
          <form id="release-edit" onSubmit={save} className="grid grid-cols-2 gap-3">
            <Field label={t('release.version')} error={err}><input className="input code" dir="ltr" value={f.version} aria-invalid={!!err} onChange={(e) => setF({ ...f, version: e.target.value })} /></Field>
            <Field label={t('release.name')}><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label={t('common.description')} className="col-span-2"><textarea className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
            <Field label={t('common.status')}><select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as ReleaseStatus })}>{RELEASE_STATUSES.map((s) => <option key={s} value={s}>{t(`releaseStatus.${s}`)}</option>)}</select></Field>
            <Field label={`${t('release.plannedDate')}${f.plannedDate ? ` · ${formatDateOnly(f.plannedDate)}` : ''}`}><input type="date" className="input" value={f.plannedDate} onChange={(e) => setF({ ...f, plannedDate: e.target.value })} /></Field>
            <Field label={t('task.milestone')}><select className="input" value={f.milestoneId} onChange={(e) => setF({ ...f, milestoneId: e.target.value })}><option value="">{t('common.none')}</option>{milestones.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</select></Field>
            <div><span className="label">{t('release.releasedAt')}</span><p className="flex h-9 items-center">{release.releasedAt ? formatDateTime(release.releasedAt, i18n.language) : '—'}</p></div>
            <p className="small muted col-span-2">{t('release.manualHint')}</p>
          </form>

          <section>
            <h3 className="mb-2">{t('release.linkedTasks')}</h3>
            <div className="mb-2 flex flex-wrap gap-2" aria-label={t('release.taskCounts')}>
              <span className="chip">{t('overview.count.open')}: {counts.open}</span>
              <span className="chip chip-success">{t('overview.count.completed')}: {counts.completed}</span>
              <span className="chip chip-blocked">{t('overview.count.blocked')}: {counts.blocked}</span>
            </div>
            <div className="space-y-2">{linked.map((x) => <TaskRow key={x.id} task={x} onOpen={openTask} showOverdue={project.settings.showOverdue} extra={<IconButton size="sm" label={t('release.unlink')} onClick={() => updateTask(x.id, { releaseId: null })}>×</IconButton>} />)}</div>
            <div className="mt-2 flex gap-2">
              <select className="input" aria-label={t('release.linkTask')} value="" onChange={(e) => e.target.value && updateTask(e.target.value, { releaseId: release.id })}><option value="">{t('release.linkTask')}</option>{free.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>
              <Button onClick={() => openNewTask({ releaseId: release.id })}><Plus size={16} aria-hidden />{t('task.add')}</Button>
            </div>
          </section>

          <section>
            <h3 className="mb-2">{t('release.checklist')}</h3>
            <ChecklistEditor items={release.checklist} onChange={(items) => updateRelease(release.id, { checklist: items })} />
          </section>

          <section>
            <div className="mb-2 flex items-center justify-between"><h3>{t('release.prereleases')}</h3>
              <div className="flex gap-1">{PRERELEASE_KINDS.map((k) => <Button key={k} size="sm" onClick={() => setPre(k)}><Plus size={14} aria-hidden />{t(`prerelease.${k}`)}</Button>)}</div></div>
            <ul className="space-y-2">
              {pres.map((p) => (
                <li key={p.id} className="card space-y-1">
                  <div className="flex items-center gap-2"><span className="chip">{t(`prerelease.${p.kind}`)}</span><span className="code font-medium">{p.version}</span><span className={statusClass(p.status)}>{t(`releaseStatus.${p.status}`)}</span>
                    <span className="ms-auto flex"><IconButton size="sm" label={t('common.edit')} onClick={() => setPre(p)}><Pencil size={16} aria-hidden /></IconButton>
                      <IconButton size="sm" label={t('common.delete')} onClick={async () => { if (await confirm({ title: t('release.deletePrerelease'), danger: true, confirmLabel: t('common.delete') })) await deletePrerelease(p.id) }}><Trash2 size={16} aria-hidden /></IconButton></span></div>
                  <p className="small muted">{p.plannedDate ? `${t('release.plannedDate')}: ${formatDateOnly(p.plannedDate)}` : ''}{p.releasedAt ? ` · ${t('release.releasedAt')}: ${formatDateTime(p.releasedAt, i18n.language)}` : ''}</p>
                  {p.notes && <p>{p.notes}</p>}
                  {!!p.checklist.length && <ProgressBar value={checklistProgress(p.checklist).percent} label={t('release.checklist')} />}
                </li>
              ))}
              {!pres.length && <li className="small muted">{t('release.noPrereleases')}</li>}
            </ul>
          </section>
          <Button variant="ghost" onClick={async () => { if (await confirm({ title: t('release.delete'), message: t('release.deleteHint'), danger: true, confirmLabel: t('common.delete') })) { await deleteRelease(release.id); onClose() } }}><Trash2 size={16} aria-hidden />{t('release.delete')}</Button>
          <PrereleaseDialog release={release} siblings={pres} value={pre} copyDefault={project.settings.prereleaseCopiesChecklist} onClose={() => setPre(null)} />
        </div>
      )}
    </Modal>
  )
}

export default function ReleasesPage() {
  const { t } = useTranslation()
  const { project } = useProjectCtx()
  const releases = useReleases(project.id)
  const pres = usePrereleases(project.id)
  const tasks = useTasks(project.id)
  const [sp, setSp] = useSearchParams()
  const [creating, setCreating] = useState(false)
  const openId = sp.get('release')
  const select = (id: string | null) => setSp((p) => { const n = new URLSearchParams(p); if (id) n.set('release', id); else n.delete('release'); return n })
  const sorted = [...releases].sort((a, b) => b.createdAt.localeCompare(a.createdAt))

  return (
    <div className="space-y-4">
      <div className="flex justify-end"><Button variant="primary" onClick={() => setCreating(true)}><Plus size={18} aria-hidden />{t('release.new')}</Button></div>
      {sorted.length ? (
        <div className="grid grid-cols-2 gap-4">
          {sorted.map((r) => {
            const c = releaseCounts(tasks.filter((x) => x.releaseId === r.id))
            const cp = checklistProgress(r.checklist)
            return (
              <button key={r.id} type="button" className="card space-y-2 text-start" onClick={() => select(r.id)}>
                <div className="flex items-center gap-2"><span className="code text-[15px] font-semibold">{r.version}</span>{r.name && <span className="muted truncate">{r.name}</span>}<span className={cx(statusClass(r.status), 'ms-auto')}>{t(`releaseStatus.${r.status}`)}</span></div>
                {r.description && <p className="muted line-clamp-2">{r.description}</p>}
                <div className="small muted flex flex-wrap gap-x-4">
                  <span>{t('release.plannedDate')}: <span dir="ltr">{formatDateOnly(r.plannedDate) || '—'}</span></span>
                  <span>{t('release.taskSummary', c)}</span>
                  <span>{t('release.prereleaseCount', { count: pres.filter((p) => p.releaseId === r.id).length })}</span>
                </div>
                <ProgressBar value={cp.percent} label={t('release.checklist')} />
              </button>
            )
          })}
        </div>
      ) : <div className="panel"><EmptyState icon={Rocket} title={t('release.empty')} hint={t('release.emptyHint')} action={<Button variant="primary" onClick={() => setCreating(true)}>{t('release.new')}</Button>} /></div>}
      <ReleaseDialog projectId={project.id} open={creating} onClose={() => setCreating(false)} onCreated={select} />
      <ReleasePanel id={openId} projectId={project.id} onClose={() => select(null)} />
    </div>
  )
}
