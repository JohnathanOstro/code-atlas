import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowDown, ArrowUp, BookOpen, Download, FileUp, Pencil, Play, Plus, Square, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { FormatTools } from '@/components/projects/FormatTools'
import { ImportDialog, type ImportStrategy } from '@/components/projects/ImportDialog'
import { useProjectCtx } from '@/components/projects/ProjectContext'
import { Button, IconButton } from '@/components/ui/Button'
import { EmptyState, Field } from '@/components/ui/Bits'
import { useConfirm, useToast } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { TaskRow } from '@/components/tasks/TaskParts'
import { addLesson, applyLearningImport, deleteLesson, exportLearningFile, finishSession, moveLesson, parseLearningJson, previewLearningImport, startSession, updateLesson, type LearningImportMode } from '@/db/learning'
import { updateTask } from '@/db/tasks'
import { LESSON_STATUSES, type LearningPlanFile, type Lesson, type LessonStatus, type Resource } from '@/domain/schemas'
import { formatDateTime } from '@/lib/dates'
import { useLessons, usePlan, useSessions, useTasks } from '@/lib/hooks'
import { cx, downloadText, errorMessage, isHttpUrl, slugify, splitLines, splitList } from '@/lib/utils'

const parseResources = (s: string): Resource[] =>
  splitLines(s).map((line) => {
    const [a, b] = line.split('|').map((x) => x.trim())
    if (b) return { title: a, url: b }
    return isHttpUrl(a) ? { title: a, url: a } : { title: a }
  })
const resourcesText = (r: Resource[]) => r.map((x) => (x.url && x.url !== x.title ? `${x.title} | ${x.url}` : x.title)).join('\n')

function LessonDialog({ projectId, value, onClose, onSaved }: { projectId: string; value: Lesson | 'new' | null; onClose: () => void; onSaved: (id: string) => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [f, setF] = useState({ title: '', topics: '', resources: '', exercises: '', notes: '', minutes: '', confidence: '', status: 'not_started' as LessonStatus })
  const [err, setErr] = useState('')
  useEffect(() => {
    if (!value) return
    setErr('')
    setF(value === 'new' ? { title: '', topics: '', resources: '', exercises: '', notes: '', minutes: '', confidence: '', status: 'not_started' }
      : { title: value.title, topics: value.topics.join(', '), resources: resourcesText(value.resources), exercises: value.exercises.join('\n'), notes: value.notes ?? '', minutes: value.estimatedMinutes?.toString() ?? '', confidence: value.confidence?.toString() ?? '', status: value.status })
  }, [value])
  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!f.title.trim()) return setErr(t('common.required'))
    const data = { title: f.title, topics: splitList(f.topics), resources: parseResources(f.resources), exercises: splitLines(f.exercises), notes: f.notes || undefined, estimatedMinutes: f.minutes ? Math.max(0, parseInt(f.minutes, 10) || 0) : null, confidence: f.confidence ? parseInt(f.confidence, 10) : null, status: f.status }
    try {
      if (value === 'new') onSaved((await addLesson(projectId, data)).id)
      else if (value) { await updateLesson(value.id, data); onSaved(value.id) }
      onClose()
    } catch (er) { toast(errorMessage(er), { kind: 'error' }) }
  }
  return (
    <Modal open={!!value} onClose={onClose} wide title={value === 'new' ? t('learning.addLesson') : t('learning.editLesson')}
      footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" type="submit" form="lesson-form">{t('common.save')}</Button></>}>
      <form id="lesson-form" onSubmit={submit} className="grid grid-cols-2 gap-3 pt-2">
        <Field label={t('common.title')} error={err} className="col-span-2"><input className="input" value={f.title} aria-invalid={!!err} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label={t('learning.topics')} hint={t('common.commaSeparated')} className="col-span-2"><input className="input" value={f.topics} onChange={(e) => setF({ ...f, topics: e.target.value })} /></Field>
        <Field label={t('learning.resources')} hint={t('learning.resourcesHint')}><textarea className="input code" dir="ltr" value={f.resources} onChange={(e) => setF({ ...f, resources: e.target.value })} /></Field>
        <Field label={t('learning.exercises')} hint={t('learning.onePerLine')}><textarea className="input" value={f.exercises} onChange={(e) => setF({ ...f, exercises: e.target.value })} /></Field>
        <Field label={t('common.status')}><select className="input" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value as LessonStatus })}>{LESSON_STATUSES.map((s) => <option key={s} value={s}>{t(`lessonStatus.${s}`)}</option>)}</select></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('learning.confidence')}><select className="input" value={f.confidence} onChange={(e) => setF({ ...f, confidence: e.target.value })}><option value="">—</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}/5</option>)}</select></Field>
          <Field label={t('learning.estimate')}><input type="number" min={0} className="input" value={f.minutes} onChange={(e) => setF({ ...f, minutes: e.target.value })} /></Field>
        </div>
        <Field label={t('common.notes')} className="col-span-2"><textarea className="input" value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
      </form>
    </Modal>
  )
}

function StartDialog({ lesson, onClose }: { lesson: Lesson | null; onClose: () => void }) {
  const { t } = useTranslation()
  const [goal, setGoal] = useState('')
  useEffect(() => { if (lesson) setGoal('') }, [lesson])
  return (
    <Modal open={!!lesson} onClose={onClose} title={t('learning.startSession')}
      footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" onClick={async () => { if (lesson) await startSession(lesson.id, goal); onClose() }}>{t('learning.startSession')}</Button></>}>
      <p className="muted mb-3">{t('learning.startHint')}</p>
      <Field label={t('learning.sessionGoal')}><textarea className="input" value={goal} onChange={(e) => setGoal(e.target.value)} /></Field>
    </Modal>
  )
}

function FinishDialog({ sessionId, lesson, onClose }: { sessionId: string | null; lesson: Lesson; onClose: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [summary, setSummary] = useState('')
  const [confidence, setConfidence] = useState('')
  const [outcome, setOutcome] = useState<'complete' | 'needs_review' | 'in_progress'>('in_progress')
  useEffect(() => { if (sessionId) { setSummary(''); setConfidence(lesson.confidence?.toString() ?? ''); setOutcome('in_progress') } }, [sessionId, lesson.confidence])
  return (
    <Modal open={!!sessionId} onClose={onClose} title={t('learning.finishSession')}
      footer={<><Button onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="primary" onClick={async () => { try { if (sessionId) await finishSession(sessionId, { summary, confidence: confidence ? parseInt(confidence, 10) : null, outcome }); onClose() } catch (e) { toast(errorMessage(e), { kind: 'error' }) } }}>{t('learning.finishSession')}</Button></>}>
      <div className="space-y-3 pt-2">
        <Field label={t('learning.summary')}><textarea className="input" maxLength={500} value={summary} onChange={(e) => setSummary(e.target.value)} /></Field>
        <Field label={t('learning.confidence')}><select className="input" value={confidence} onChange={(e) => setConfidence(e.target.value)}><option value="">—</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}/5</option>)}</select></Field>
        <fieldset className="space-y-1.5">
          <legend className="label">{t('learning.outcome')}</legend>
          {(['in_progress', 'complete', 'needs_review'] as const).map((o) => (
            <label key={o} className="check"><input type="radio" name="outcome" checked={outcome === o} onChange={() => setOutcome(o)} />{t(`learning.outcome.${o}`)}</label>
          ))}
        </fieldset>
      </div>
    </Modal>
  )
}

export default function LearningPage() {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const { project, openTask, openNewTask } = useProjectCtx()
  const lessons = useLessons(project.id)
  const plan = usePlan(project.id)
  const sessions = useSessions(project.id)
  const tasks = useTasks(project.id)
  const [sp, setSp] = useSearchParams()
  const [editing, setEditing] = useState<Lesson | 'new' | null>(null)
  const [starting, setStarting] = useState<Lesson | null>(null)
  const [finishing, setFinishing] = useState<string | null>(null)
  const [importing, setImporting] = useState(false)

  const sorted = useMemo(() => [...lessons].sort((a, b) => a.order - b.order), [lessons])
  const selId = sp.get('lesson')
  const sel = sorted.find((l) => l.id === selId) ?? sorted[0]
  const index = sel ? sorted.indexOf(sel) : -1
  const select = (id: string) => setSp((p) => { const n = new URLSearchParams(p); n.set('lesson', id); return n })
  const linked = sel ? tasks.filter((x) => x.lessonId === sel.id) : []
  const free = tasks.filter((x) => !x.lessonId)
  const mine = sel ? sessions.filter((s) => s.lessonId === sel.id).sort((a, b) => b.startedAt.localeCompare(a.startedAt)) : []
  const active = mine.find((s) => !s.endedAt)

  const strategy: ImportStrategy<LearningPlanFile> = {
    title: t('learning.import'), accept: '.json,application/json', modes: ['merge', 'replace'],
    hint: <div className="space-y-2"><p className="muted">{t('learning.importHint')}</p><FormatTools kind="learning" /></div>,
    parse: (_n, text) => parseLearningJson(text),
    preview: async (file, mode) => {
      const p = await previewLearningImport(project.id, file, mode as LearningImportMode)
      return { lines: [t('import.previewLessons', p.lessons), t('import.previewLinks', { count: p.links }), ...(mode === 'replace' ? [t('import.snapshotNote')] : [])], warnings: p.warnings }
    },
    apply: async (file, mode) => { await applyLearningImport(project.id, file, mode as LearningImportMode) },
  }

  return (
    <div className="space-y-4">
      <p className="muted">{plan?.title && plan.title !== 'Learning plan' ? `${plan.title} · ` : ''}{t('learning.note')}</p>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => setEditing('new')}><Plus size={18} aria-hidden />{t('learning.addLesson')}</Button>
        <Button onClick={() => setImporting(true)}><FileUp size={16} aria-hidden />{t('learning.import')}</Button>
        <Button onClick={async () => downloadText(`${slugify(project.name)}-learning-plan.json`, JSON.stringify(await exportLearningFile(project.id), null, 2))}><Download size={16} aria-hidden />{t('learning.export')}</Button>
      </div>

      {!sorted.length ? (
        <div className="panel"><EmptyState icon={BookOpen} title={t('learning.empty')} hint={t('learning.emptyHint')} action={<Button variant="primary" onClick={() => setEditing('new')}>{t('learning.addLesson')}</Button>} /></div>
      ) : (
        <div className="grid grid-cols-[320px_1fr] gap-4">
          <nav aria-label={t('learning.lessons')} className="panel space-y-1 self-start p-2">
            <ol className="space-y-1">
              {sorted.map((l, i) => (
                <li key={l.id}>
                  <button type="button" aria-current={sel?.id === l.id ? 'true' : undefined} onClick={() => select(l.id)} className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-2 text-start', sel?.id === l.id ? 'bg-elevated' : 'hover:bg-elevated')}>
                    <span className="small muted w-5 shrink-0 tabular-nums">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{l.title}</span>
                    <span className={cx('chip', l.status === 'complete' && 'chip-success', l.status === 'in_progress' && 'chip-info', l.status === 'needs_review' && 'chip-warning')}>{t(`lessonStatus.${l.status}`)}</span>
                  </button>
                </li>
              ))}
            </ol>
          </nav>

          {sel && (
            <article className="panel space-y-4" aria-labelledby="lesson-title">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="lesson-title" className="me-auto">{index + 1}. {sel.title}</h2>
                {active ? <Button variant="primary" onClick={() => setFinishing(active.id)}><Square size={16} aria-hidden />{t('learning.finishSession')}</Button>
                  : <Button variant="primary" onClick={() => setStarting(sel)}><Play size={16} aria-hidden />{t('learning.startSession')}</Button>}
                <IconButton label={t('roadmap.moveUp')} disabled={index === 0} onClick={() => moveLesson(sel.id, -1)}><ArrowUp size={18} aria-hidden /></IconButton>
                <IconButton label={t('roadmap.moveDown')} disabled={index === sorted.length - 1} onClick={() => moveLesson(sel.id, 1)}><ArrowDown size={18} aria-hidden /></IconButton>
                <IconButton label={t('common.edit')} onClick={() => setEditing(sel)}><Pencil size={18} aria-hidden /></IconButton>
                <IconButton label={t('common.delete')} onClick={async () => { if (await confirm({ title: t('learning.deleteLesson'), message: t('learning.deleteLessonHint'), danger: true, confirmLabel: t('common.delete') })) { await deleteLesson(sel.id); toast(t('learning.lessonDeleted')) } }}><Trash2 size={18} aria-hidden /></IconButton>
              </div>
              {active && <div role="status" className="rounded-xl border p-3 small" style={{ borderColor: 'var(--primary)' }}><strong>{t('learning.sessionActive')}</strong> {formatDateTime(active.startedAt, i18n.language)}{active.goal ? ` — ${active.goal}` : ''}</div>}
              <dl className="grid grid-cols-3 gap-3">
                <div><dt className="label">{t('common.status')}</dt><dd>{t(`lessonStatus.${sel.status}`)}</dd></div>
                <div><dt className="label">{t('learning.confidence')}</dt><dd>{sel.confidence ? `${sel.confidence}/5` : '—'}</dd></div>
                <div><dt className="label">{t('learning.estimate')}</dt><dd>{sel.estimatedMinutes ? t('learning.minutes', { count: sel.estimatedMinutes }) : '—'}</dd></div>
              </dl>
              <section><h3 className="mb-1">{t('learning.topics')}</h3>{sel.topics.length ? <div className="flex flex-wrap gap-1.5">{sel.topics.map((x) => <span key={x} className="chip">{x}</span>)}</div> : <p className="muted">—</p>}</section>
              {!!sel.resources.length && <section><h3 className="mb-1">{t('learning.resources')}</h3><ul className="list-disc space-y-1 ps-5">{sel.resources.map((r, i) => <li key={i}>{r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a> : r.title}</li>)}</ul></section>}
              {!!sel.exercises.length && <section><h3 className="mb-1">{t('learning.exercises')}</h3><ul className="list-disc space-y-1 ps-5">{sel.exercises.map((x, i) => <li key={i}>{x}</li>)}</ul></section>}
              {sel.notes && <section><h3 className="mb-1">{t('common.notes')}</h3><p className="prose-pre">{sel.notes}</p></section>}

              <section>
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <h3 className="me-auto">{t('learning.linkedTasks')}</h3>
                  <Link to={`/p/${project.id}/tasks?lesson=${sel.id}`} className="small">{t('learning.viewInTasks')}</Link>
                  <Button size="sm" onClick={() => openNewTask({ lessonId: sel.id })}><Plus size={16} aria-hidden />{t('task.add')}</Button>
                </div>
                <p className="small muted mb-2">{t('learning.tasksIndependent')}</p>
                <div className="space-y-2">{linked.map((x) => <TaskRow key={x.id} task={x} onOpen={openTask} showOverdue={project.settings.showOverdue} />)}</div>
                {!!free.length && (
                  <label className="mt-2 block"><span className="label">{t('learning.linkTask')}</span>
                    <select className="input max-w-sm" value="" onChange={(e) => e.target.value && updateTask(e.target.value, { lessonId: sel.id })}><option value="">{t('learning.chooseTask')}</option>{free.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select>
                  </label>
                )}
              </section>

              <section><h3 className="mb-1">{t('learning.sessions')}</h3>
                {mine.length ? <ul className="space-y-2">{mine.map((s) => (
                  <li key={s.id} className="rounded-xl bg-elevated p-3 small">
                    <p className="tabular-nums">{formatDateTime(s.startedAt, i18n.language)}{s.endedAt ? ` → ${formatDateTime(s.endedAt, i18n.language)}` : ` · ${t('learning.sessionActive')}`}</p>
                    {s.goal && <p><span className="muted">{t('learning.sessionGoal')}:</span> {s.goal}</p>}
                    {s.summary && <p><span className="muted">{t('learning.summary')}:</span> {s.summary}</p>}
                  </li>))}</ul> : <p className="muted">{t('learning.noSessions')}</p>}
              </section>
            </article>
          )}
        </div>
      )}
      <LessonDialog projectId={project.id} value={editing} onClose={() => setEditing(null)} onSaved={select} />
      <StartDialog lesson={starting} onClose={() => setStarting(null)} />
      {sel && <FinishDialog sessionId={finishing} lesson={sel} onClose={() => setFinishing(null)} />}
      <ImportDialog open={importing} onClose={() => setImporting(false)} strategy={strategy} />
    </div>
  )
}
