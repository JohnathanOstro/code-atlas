import { Check, Circle } from 'lucide-react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { BlockedChip, OverdueChip, PriorityChip, TagChips } from '@/components/ui/Bits'
import { useToast } from '@/components/ui/Feedback'
import { updateTask } from '@/db/tasks'
import { isOverdue } from '@/domain/helpers'
import type { ActivityEvent, Task } from '@/domain/schemas'
import { formatDateOnly, todayLocal } from '@/lib/dates'
import { cx, errorMessage } from '@/lib/utils'

/** One line for a task in lists (Tasks page, Roadmap, Learning, Releases). It always edits the canonical task. */
export function TaskRow({ task, onOpen, showOverdue = true, extra }: { task: Task; onOpen: (id: string) => void; showOverdue?: boolean; extra?: React.ReactNode }) {
  const { t } = useTranslation()
  const toast = useToast()
  const done = task.status === 'completed'
  const overdue = showOverdue && isOverdue(task, todayLocal())
  return (
    <div
      className={cx('flex items-center gap-3 rounded-xl border px-3 py-2', overdue && 'border-s-[3px]')}
      data-completed={done}
      style={{
        background: done ? 'color-mix(in srgb, var(--success-bg) 14%, var(--elevated))' : 'var(--elevated)',
        borderColor: done ? 'var(--success-border)' : overdue ? 'var(--overdue-bg)' : undefined,
      }}
    >
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={done ? t('task.reopen') : t('task.complete')}
        className="shrink-0 rounded-full"
        style={{ color: done ? 'var(--success-bg)' : 'var(--muted-text)' }}
        onClick={() => updateTask(task.id, { status: done ? 'todo' : 'completed' }).catch((e) => toast(errorMessage(e), { kind: 'error' }))}
      >
        {done ? <Check size={18} className="rounded-full p-0.5" style={{ background: 'var(--success-bg)', color: 'var(--success-text)' }} aria-hidden /> : <Circle size={18} aria-hidden />}
      </button>
      <button type="button" className="min-w-0 flex-1 text-start" onClick={() => onOpen(task.id)}>
        <span className={cx('block truncate', done && 'muted line-through')}>{task.title}</span>
      </button>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">
        {extra}
        <TagChips tags={task.tags} max={2} />
        {task.blocked && !done && <BlockedChip reason={task.blockedReason} />}
        {overdue && <OverdueChip />}
        {task.dueDate && <span className="small muted tabular-nums" dir="ltr">{formatDateOnly(task.dueDate)}</span>}
        <PriorityChip priority={task.priority} />
      </div>
    </div>
  )
}

/** Human-readable, translated line for an activity event. */
export function describeActivity(t: TFunction, e: ActivityEvent): string {
  const d = e.data ?? {}
  const tr = (ns: string, v: unknown) => (v ? t(`${ns}.${String(v)}`) : '')
  const ns = e.type.startsWith('release.') ? 'releaseStatus' : e.type.includes('priority') ? 'priority' : 'status'
  const text = t(`activity.${e.type}`, {
    title: d.title ?? '',
    version: d.version ?? '',
    from: tr(ns, d.from),
    to: tr(ns, d.to),
    outcome: d.outcome ? t(`lessonOutcome.${String(d.outcome)}`) : '',
    defaultValue: e.type,
  })
  return text
}
