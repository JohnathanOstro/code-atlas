import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Bits'
import { useToast } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { Skeleton } from '@/components/ui/Bits'
import { db } from '@/db/db'
import { restoreFromTrash, trashTask } from '@/db/trash'
import { updateTask } from '@/db/tasks'
import { PRIORITIES, TASK_STATUSES, type Priority, type Task, type TaskStatus } from '@/domain/schemas'
import { formatDateOnly, formatDateTime } from '@/lib/dates'
import { useActivity, useLessons, useMilestones, useReleases } from '@/lib/hooks'
import { errorMessage, isHttpUrl, splitLines, splitList } from '@/lib/utils'
import { describeActivity } from './TaskParts'

function TaskForm({ task, projectId, onClose }: { task: Task; projectId: string; onClose: () => void }) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const lessons = useLessons(projectId)
  const milestones = useMilestones(projectId)
  const releases = useReleases(projectId)
  const activity = useActivity(projectId, task.id, 30)
  const [error, setError] = useState('')
  const [linkError, setLinkError] = useState('')
  const [f, setF] = useState({
    title: task.title, description: task.description ?? '', status: task.status as TaskStatus, priority: task.priority as Priority,
    dueDate: task.dueDate ?? '', tags: task.tags.join(', '), blocked: task.blocked, blockedReason: task.blockedReason ?? '',
    lessonId: task.lessonId ?? '', milestoneId: task.milestoneId ?? '', releaseId: task.releaseId ?? '', note: task.note ?? '', links: task.links.join('\n'),
  })
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }))

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!f.title.trim()) return setError(t('common.required'))
    const links = splitLines(f.links)
    const bad = links.find((l) => !isHttpUrl(l))
    if (bad) return setLinkError(t('task.badLink', { url: bad }))
    setError('')
    setLinkError('')
    try {
      await updateTask(task.id, {
        title: f.title, description: f.description || undefined, status: f.status, priority: f.priority, dueDate: f.dueDate || null,
        tags: splitList(f.tags), blocked: f.blocked, blockedReason: f.blocked ? f.blockedReason : undefined,
        lessonId: f.lessonId || null, milestoneId: f.milestoneId || null, releaseId: f.releaseId || null, note: f.note || undefined, links,
      })
      toast(t('task.saved'), { kind: 'success' })
    } catch (err) {
      toast(errorMessage(err), { kind: 'error' })
    }
  }

  async function remove() {
    const trashId = await trashTask(task.id)
    onClose()
    toast(t('task.movedToTrash'), { action: { label: t('common.undo'), onClick: () => void restoreFromTrash(trashId) } })
  }

  const completed = f.status === 'completed'
  return (
    <form id="task-form" onSubmit={save} className="space-y-3 pt-2">
      <Field label={t('common.title')} error={error}>
        <input className="input" value={f.title} aria-invalid={!!error} onChange={(e) => set('title', e.target.value)} />
      </Field>
      <Field label={t('common.description')}>
        <textarea className="input" value={f.description} onChange={(e) => set('description', e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('common.status')}>
          <select className="input" value={f.status} onChange={(e) => set('status', e.target.value as TaskStatus)}>
            {TASK_STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}
          </select>
        </Field>
        <Field label={t('common.priority')}>
          <select className="input" value={f.priority} onChange={(e) => set('priority', e.target.value as Priority)}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{t(`priority.${p}`)}</option>)}
          </select>
        </Field>
        <Field label={`${t('common.dueDate')}${f.dueDate ? ` · ${formatDateOnly(f.dueDate)}` : ''}`}>
          <input type="date" className="input" value={f.dueDate} onChange={(e) => set('dueDate', e.target.value)} />
        </Field>
        <Field label={t('common.tags')} hint={t('common.commaSeparated')}>
          <input className="input" value={f.tags} onChange={(e) => set('tags', e.target.value)} />
        </Field>
      </div>

      <fieldset className="space-y-2 rounded-xl border p-3">
        <legend className="small muted px-1">{t('task.blocked')}</legend>
        <label className="check">
          <input type="checkbox" checked={f.blocked && !completed} disabled={completed} onChange={(e) => set('blocked', e.target.checked)} />
          {t('task.markBlocked')}
        </label>
        {completed && <p className="small muted">{t('task.completedNotBlocked')}</p>}
        {f.blocked && !completed && (
          <Field label={t('task.blockedReason')}>
            <input className="input" value={f.blockedReason} onChange={(e) => set('blockedReason', e.target.value)} />
          </Field>
        )}
      </fieldset>

      <div className="grid grid-cols-3 gap-3">
        <Field label={t('task.lesson')}>
          <select className="input" value={f.lessonId} onChange={(e) => set('lessonId', e.target.value)}>
            <option value="">{t('common.none')}</option>
            {[...lessons].sort((a, b) => a.order - b.order).map((l, i) => <option key={l.id} value={l.id}>{i + 1}. {l.title}</option>)}
          </select>
        </Field>
        <Field label={t('task.milestone')}>
          <select className="input" value={f.milestoneId} onChange={(e) => set('milestoneId', e.target.value)}>
            <option value="">{t('common.none')}</option>
            {[...milestones].sort((a, b) => a.order - b.order).map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
          </select>
        </Field>
        <Field label={t('task.release')}>
          <select className="input" value={f.releaseId} onChange={(e) => set('releaseId', e.target.value)}>
            <option value="">{t('common.none')}</option>
            {releases.map((r) => <option key={r.id} value={r.id}>{r.version}</option>)}
          </select>
        </Field>
      </div>

      <Field label={t('task.note')}>
        <textarea className="input" value={f.note} onChange={(e) => set('note', e.target.value)} />
      </Field>
      <Field label={t('task.links')} hint={t('task.linksHint')} error={linkError}>
        <textarea className="input code" dir="ltr" value={f.links} aria-invalid={!!linkError} onChange={(e) => set('links', e.target.value)} />
      </Field>

      <section aria-label={t('task.history')}>
        <h3 className="mb-2">{t('task.history')}</h3>
        <ul className="space-y-1 small">
          {activity.map((a) => (
            <li key={a.id} className="flex justify-between gap-3">
              <span>{describeActivity(t, a)}</span>
              <time className="muted shrink-0" dateTime={a.at}>{formatDateTime(a.at, i18n.language)}</time>
            </li>
          ))}
          {!activity.length && <li className="muted">{t('task.noHistory')}</li>}
        </ul>
      </section>
      <div className="flex justify-between pt-2">
        <Button variant="ghost" onClick={remove}>
          <Trash2 size={16} aria-hidden /> {t('task.moveToTrash')}
        </Button>
      </div>
    </form>
  )
}

export function TaskPanel({ taskId, projectId, onClose }: { taskId: string | null; projectId: string; onClose: () => void }) {
  const { t } = useTranslation()
  const task = useLiveQuery(async () => (taskId ? ((await db.tasks.get(taskId)) ?? null) : undefined), [taskId])
  useEffect(() => {
    if (taskId && task === null) onClose() // deleted elsewhere
  }, [taskId, task, onClose])

  return (
    <Modal
      open={!!taskId}
      onClose={onClose}
      variant="side"
      title={t('task.details')}
      footer={
        <>
          <Button onClick={onClose}>{t('common.close')}</Button>
          <Button variant="primary" type="submit" form="task-form" disabled={!task}>
            {t('common.save')}
          </Button>
        </>
      }
    >
      {task ? <TaskForm key={task.id} task={task} projectId={projectId} onClose={onClose} /> : <Skeleton className="mt-3 h-40" />}
    </Modal>
  )
}
