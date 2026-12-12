import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, Check, Download, FileUp, LayoutTemplate, Pencil, Plus, Trash2, Route, Circle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { FormatTools } from '@/components/projects/FormatTools'
import { ImportDialog, type ImportStrategy } from '@/components/projects/ImportDialog'
import { useProjectCtx } from '@/components/projects/ProjectContext'
import { Button, IconButton } from '@/components/ui/Button'
import { BlockedChip, EmptyState, Field, OverdueChip, PriorityChip, ProgressBar, Tabs } from '@/components/ui/Bits'
import { useConfirm, useToast } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { TaskRow } from '@/components/tasks/TaskParts'
import { ROADMAP_TEMPLATES } from '@/content/roadmapTemplates'
import { addMilestone, applyRoadmapImport, applyRoadmapTemplate, deleteMilestone, exportRoadmapFile, moveMilestone, parseRoadmapText, previewRoadmapImport, updateMilestone, type RoadmapImportMode } from '@/db/roadmap'
import { updateTask } from '@/db/tasks'
import { buildRoadmapView, isOverdue, type MilestoneView } from '@/domain/helpers'
import type { Milestone, RoadmapFile } from '@/domain/schemas'
import { formatDateOnly, todayLocal } from '@/lib/dates'
import { useMilestones, useTasks } from '@/lib/hooks'
import { cx, downloadText, errorMessage, slugify } from '@/lib/utils'

function MilestoneDialog({ projectId, value, onClose }: { projectId: string; value: Milestone | 'new' | null; onClose: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [f, setF] = useState({ title: '', description: '', targetDate: '' })
  const [err, setErr] = useState('')
  useEffect(() => {
    if (value) {
      setErr('')
      setF(value === 'new' ? { title: '', description: '', targetDate: '' } : { title: value.title, description: value.description ?? '', targetDate: value.targetDate ?? '' })
    }
  }, [value])
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!f.title.trim()) return setErr(t('common.required'))
    try {
      if (value === 'new') await addMilestone(projectId, { title: f.title, description: f.description, targetDate: f.targetDate || null })
      else if (value) await updateMilestone(value.id, { title: f.title, description: f.description || undefined, targetDate: f.targetDate || null })
      onClose()
    } catch (er) {
      toast(errorMessage(er), { kind: 'error' })
    }
  }
  return (
    <Modal open={!!value} onClose={onClose} title={value === 'new' ? t('roadmap.addMilestone') : t('roadmap.editMilestone')}
      footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" type="submit" form="ms-form">{t('common.save')}</Button></>}>
      <form id="ms-form" onSubmit={submit} className="space-y-3 pt-2">
        <Field label={t('common.title')} error={err}><input className="input" value={f.title} aria-invalid={!!err} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label={t('common.description')}><textarea className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <Field label={`${t('roadmap.targetDate')}${f.targetDate ? ` · ${formatDateOnly(f.targetDate)}` : ''}`}><input type="date" className="input" value={f.targetDate} onChange={(e) => setF({ ...f, targetDate: e.target.value })} /></Field>
      </form>
    </Modal>
  )
}

function TemplateDialog({ projectId, open, onClose }: { projectId: string; open: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [id, setId] = useState(ROADMAP_TEMPLATES[0].id)
  return (
    <Modal open={open} onClose={onClose} title={t('roadmap.applyTemplate')}
      footer={<><Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="primary" onClick={async () => { try { await applyRoadmapTemplate(projectId, id); toast(t('roadmap.templateApplied'), { kind: 'success' }); onClose() } catch (e) { toast(errorMessage(e), { kind: 'error' }) } }}>{t('common.apply')}</Button></>}>
      <p className="muted mb-3">{t('roadmap.templateHint')}</p>
      <div role="radiogroup" className="space-y-2">
        {ROADMAP_TEMPLATES.map((x) => (
          <label key={x.id} className="card flex cursor-pointer items-start gap-3">
            <input type="radio" name="tpl" className="mt-1" checked={id === x.id} onChange={() => setId(x.id)} />
            <span><span className="block font-medium">{x.name}</span><span className="small muted">{x.description} · {x.milestones.length} {t('roadmap.milestones')}</span></span>
          </label>
        ))}
      </div>
    </Modal>
  )
}

function CheckButton({ done, id }: { done: boolean; id: string }) {
  const { t } = useTranslation()
  return (
    <button type="button" role="checkbox" aria-checked={done} aria-label={done ? t('task.reopen') : t('task.complete')} style={{ color: done ? 'var(--success-bg)' : 'var(--muted-text)' }}
      onClick={() => updateTask(id, { status: done ? 'todo' : 'completed' })}>
      {done ? <Check size={18} className="rounded-full p-0.5" style={{ background: 'var(--success-bg)', color: 'var(--success-text)' }} aria-hidden /> : <Circle size={18} aria-hidden />}
    </button>
  )
}

export default function RoadmapPage() {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const { project, openTask, openNewTask } = useProjectCtx()
  const milestones = useMilestones(project.id)
  const tasks = useTasks(project.id)
  const [sp] = useSearchParams()
  const [view, setView] = useState<'timeline' | 'table'>('timeline')
  const [editing, setEditing] = useState<Milestone | 'new' | null>(null)
  const [importing, setImporting] = useState(false)
  const [templating, setTemplating] = useState(false)
  const today = todayLocal()
  const rows = useMemo(() => buildRoadmapView(milestones, tasks), [milestones, tasks])
  const focus = sp.get('milestone')
  useEffect(() => {
    if (focus) document.getElementById(`ms-${focus}`)?.scrollIntoView({ block: 'center' })
  }, [focus, rows.length])

  const strategy: ImportStrategy<RoadmapFile> = {
    title: t('roadmap.import'),
    accept: '.json,.csv,application/json,text/csv',
    modes: ['merge', 'replace'],
    hint: <div className="space-y-2"><p className="muted">{t('roadmap.importHint')}</p><FormatTools kind="roadmap" /></div>,
    parse: parseRoadmapText,
    preview: async (file, mode) => {
      const p = await previewRoadmapImport(project.id, file, mode as RoadmapImportMode)
      return { lines: [t('import.previewMilestones', p.milestones), t('import.previewTasks', p.tasks), ...(mode === 'replace' ? [t('import.snapshotNote')] : [])], warnings: p.warnings }
    },
    apply: async (file, mode) => { await applyRoadmapImport(project.id, file, mode as RoadmapImportMode) },
  }

  async function remove(m: Milestone) {
    if (await confirm({ title: t('roadmap.deleteMilestone'), message: t('roadmap.deleteMilestoneHint'), danger: true, confirmLabel: t('common.delete') })) await deleteMilestone(m.id)
  }

  const MilestoneHead = ({ r, i }: { r: MilestoneView; i: number }) => (
    <div className="flex flex-wrap items-center gap-2">
      <h3 className="text-[16px]">{r.milestone.title}</h3>
      <span className={cx('chip', r.status === 'completed' && 'chip-success', r.status === 'in_progress' && 'chip-info')}>
        {r.status === 'completed' && <Check size={12} aria-hidden />}{t(`milestoneStatus.${r.status}`)}
      </span>
      {r.milestone.targetDate && <span className="small muted tabular-nums" dir="ltr">{formatDateOnly(r.milestone.targetDate)}</span>}
      <div className="ms-auto flex">
        <IconButton size="sm" label={t('roadmap.moveUp')} disabled={i === 0} onClick={() => moveMilestone(r.milestone.id, -1)}><ArrowUp size={16} aria-hidden /></IconButton>
        <IconButton size="sm" label={t('roadmap.moveDown')} disabled={i === rows.length - 1} onClick={() => moveMilestone(r.milestone.id, 1)}><ArrowDown size={16} aria-hidden /></IconButton>
        <IconButton size="sm" label={t('common.edit')} onClick={() => setEditing(r.milestone)}><Pencil size={16} aria-hidden /></IconButton>
        <IconButton size="sm" label={t('common.delete')} onClick={() => remove(r.milestone)}><Trash2 size={16} aria-hidden /></IconButton>
      </div>
    </div>
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="w-64"><Tabs label={t('roadmap.view')} value={view} onChange={setView} items={[{ id: 'timeline', label: t('roadmap.timeline') }, { id: 'table', label: t('roadmap.table') }]} /></div>
        <div className="ms-auto flex flex-wrap gap-2">
          <Button onClick={() => setTemplating(true)}><LayoutTemplate size={16} aria-hidden />{t('roadmap.applyTemplate')}</Button>
          <Button onClick={() => setImporting(true)}><FileUp size={16} aria-hidden />{t('roadmap.import')}</Button>
          <Button onClick={async () => downloadText(`${slugify(project.name)}-roadmap.json`, JSON.stringify(await exportRoadmapFile(project.id), null, 2))}><Download size={16} aria-hidden />{t('roadmap.export')}</Button>
          <Button variant="primary" onClick={() => setEditing('new')}><Plus size={18} aria-hidden />{t('roadmap.addMilestone')}</Button>
        </div>
      </div>

      {!rows.length && <div className="panel"><EmptyState icon={Route} title={t('roadmap.empty')} hint={t('roadmap.emptyHint')} action={<Button variant="primary" onClick={() => setEditing('new')}>{t('roadmap.addMilestone')}</Button>} /></div>}

      {view === 'timeline' ? (
        <ol className="space-y-4 border-s ps-6">
          {rows.map((r, i) => (
            <li key={r.milestone.id} id={`ms-${r.milestone.id}`} className="relative">
              <span aria-hidden className="absolute -start-[31px] top-6 h-3 w-3 rounded-full border-2" style={{ background: r.status === 'completed' ? 'var(--success-bg)' : 'var(--surface)', borderColor: r.status === 'completed' ? 'var(--success-border)' : 'var(--primary)' }} />
              <article className="card space-y-3" style={focus === r.milestone.id ? { borderColor: 'var(--primary)' } : undefined}>
                <MilestoneHead r={r} i={i} />
                {r.milestone.description && <p className="muted">{r.milestone.description}</p>}
                <ProgressBar value={r.stats.percent} label={r.milestone.title} />
                <div className="space-y-2">{r.tasks.map((x) => <TaskRow key={x.id} task={x} onOpen={openTask} showOverdue={project.settings.showOverdue} />)}</div>
                <Button size="sm" onClick={() => openNewTask({ milestoneId: r.milestone.id })}><Plus size={16} aria-hidden />{t('task.add')}</Button>
              </article>
            </li>
          ))}
        </ol>
      ) : (
        !!rows.length && (
          <div className="panel overflow-x-auto p-0">
            <table className="w-full text-start">
              <thead className="small muted"><tr>{['task.title', 'common.status', 'common.priority', 'common.dueDate'].map((k) => <th key={k} scope="col" className="px-4 py-2 text-start font-medium">{t(k === 'task.title' ? 'common.title' : k)}</th>)}</tr></thead>
              {rows.map((r, i) => (
                <tbody key={r.milestone.id} id={`ms-${r.milestone.id}`} className="border-t">
                  <tr style={{ background: 'var(--elevated)' }}><td colSpan={4} className="px-4 py-2"><MilestoneHead r={r} i={i} /></td></tr>
                  {r.tasks.map((x) => {
                    const done = x.status === 'completed'
                    return (
                      <tr key={x.id} className="border-t" style={done ? { background: 'color-mix(in srgb, var(--success-bg) 12%, transparent)' } : undefined}>
                        <td className="flex items-center gap-2 px-4 py-2"><CheckButton done={done} id={x.id} />
                          <button type="button" className={cx('text-start', done && 'muted line-through')} onClick={() => openTask(x.id)}>{x.title}</button>
                          {x.blocked && !done && <BlockedChip reason={x.blockedReason} />}
                          {project.settings.showOverdue && isOverdue(x, today) && <OverdueChip />}</td>
                        <td className="px-4 py-2">{t(`status.${x.status}`)}</td>
                        <td className="px-4 py-2"><PriorityChip priority={x.priority} /></td>
                        <td className="px-4 py-2 tabular-nums" dir="ltr">{formatDateOnly(x.dueDate)}</td>
                      </tr>
                    )
                  })}
                  {!r.tasks.length && <tr className="border-t"><td colSpan={4} className="small muted px-4 py-2">{t('roadmap.noTasks')}</td></tr>}
                </tbody>
              ))}
            </table>
          </div>
        )
      )}

      <MilestoneDialog projectId={project.id} value={editing} onClose={() => setEditing(null)} />
      <TemplateDialog projectId={project.id} open={templating} onClose={() => setTemplating(false)} />
      <ImportDialog open={importing} onClose={() => setImporting(false)} strategy={strategy} onDone={() => toast(t('roadmap.imported'))} />
    </div>
  )
}
