import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ListChecks, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useProjectCtx } from '@/components/projects/ProjectContext'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/Bits'
import { TaskRow } from '@/components/tasks/TaskParts'
import { isOpen, isOverdue } from '@/domain/helpers'
import { PRIORITIES, PRIORITY_RANK, TASK_STATUSES } from '@/domain/schemas'
import { addDays, todayLocal } from '@/lib/dates'
import { useLessons, useMilestones, useReleases, useTasks } from '@/lib/hooks'
import { cx, uniq } from '@/lib/utils'

type Sort = 'priority' | 'due' | 'created'
const BLANK = { status: '', priority: '', tag: '', due: '', blocked: '', milestone: '', release: '', lesson: '' }

export default function TasksPage() {
  const { t } = useTranslation()
  const { project, openTask, openNewTask } = useProjectCtx()
  const tasks = useTasks(project.id)
  const milestones = useMilestones(project.id)
  const releases = useReleases(project.id)
  const lessons = useLessons(project.id)
  const [sp] = useSearchParams()
  const [q, setQ] = useState('')
  const [f, setF] = useState({ ...BLANK, lesson: sp.get('lesson') ?? '' })
  const [sort, setSort] = useState<Sort>('priority')
  const set = (k: keyof typeof BLANK, v: string) => setF((s) => ({ ...s, [k]: v }))
  const today = todayLocal()
  const tags = useMemo(() => uniq(tasks.flatMap((x) => x.tags)).sort(), [tasks])

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    const week = addDays(today, 7)
    const list = tasks.filter((x) => {
      if (s && !`${x.title} ${x.description ?? ''} ${x.tags.join(' ')}`.toLowerCase().includes(s)) return false
      if (f.status && x.status !== f.status) return false
      if (f.priority && x.priority !== f.priority) return false
      if (f.tag && !x.tags.includes(f.tag)) return false
      if (f.milestone && x.milestoneId !== f.milestone) return false
      if (f.release && x.releaseId !== f.release) return false
      if (f.lesson === 'any' ? !x.lessonId : f.lesson && x.lessonId !== f.lesson) return false
      const blocked = x.blocked && isOpen(x)
      if (f.blocked === 'blocked' && !blocked) return false
      if (f.blocked === 'unblocked' && blocked) return false
      if (f.due === 'overdue' && !isOverdue(x, today)) return false
      if (f.due === 'today' && x.dueDate !== today) return false
      if (f.due === 'week' && !(x.dueDate && x.dueDate >= today && x.dueDate <= week)) return false
      if (f.due === 'none' && x.dueDate) return false
      if (f.due === 'has' && !x.dueDate) return false
      return true
    })
    return list.sort((a, b) => {
      if (sort === 'due') return (a.dueDate ?? '9999').localeCompare(b.dueDate ?? '9999') || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]
      if (sort === 'created') return b.createdAt.localeCompare(a.createdAt)
      return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.order - b.order
    })
  }, [tasks, q, f, sort, today])

  const quick = [
    { key: 'blocked', label: t('tasks.quick.blocked'), on: f.blocked === 'blocked', toggle: () => set('blocked', f.blocked === 'blocked' ? '' : 'blocked') },
    { key: 'nodue', label: t('tasks.quick.noDue'), on: f.due === 'none', toggle: () => set('due', f.due === 'none' ? '' : 'none') },
    { key: 'lesson', label: t('tasks.quick.lesson'), on: !!f.lesson, toggle: () => set('lesson', f.lesson ? '' : 'any') },
  ]
  const filtering = q || Object.values(f).some(Boolean)

  const Select = ({ k, label, children }: { k: keyof typeof BLANK; label: string; children: React.ReactNode }) => (
    <label className="block">
      <span className="label">{label}</span>
      <select className="input" value={f[k]} onChange={(e) => set(k, e.target.value)}>
        <option value="">{t('common.any')}</option>
        {children}
      </select>
    </label>
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <input type="search" className="input max-w-sm" aria-label={t('tasks.search')} placeholder={t('tasks.search')} value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          {quick.map((x) => (
            <button key={x.key} type="button" aria-pressed={x.on} onClick={x.toggle} className={cx('chip h-8 cursor-pointer px-3', x.on && 'chip-info')}>{x.label}</button>
          ))}
        </div>
        <div className="ms-auto flex items-center gap-2">
          <label className="flex items-center gap-2"><span className="small muted">{t('tasks.sort')}</span>
            <select className="input w-40" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
              <option value="priority">{t('tasks.sort.priority')}</option>
              <option value="due">{t('tasks.sort.due')}</option>
              <option value="created">{t('tasks.sort.created')}</option>
            </select>
          </label>
          <Button variant="primary" onClick={() => openNewTask()}><Plus size={18} aria-hidden />{t('task.add')}</Button>
        </div>
      </div>

      <details className="panel">
        <summary className="cursor-pointer font-medium">{t('tasks.filters')}</summary>
        <div className="mt-3 grid grid-cols-4 gap-3">
          <Select k="status" label={t('common.status')}>{TASK_STATUSES.map((s) => <option key={s} value={s}>{t(`status.${s}`)}</option>)}</Select>
          <Select k="priority" label={t('common.priority')}>{PRIORITIES.map((p) => <option key={p} value={p}>{t(`priority.${p}`)}</option>)}</Select>
          <Select k="tag" label={t('common.tags')}>{tags.map((x) => <option key={x} value={x}>{x}</option>)}</Select>
          <Select k="due" label={t('common.dueDate')}>
            {(['overdue', 'today', 'week', 'has', 'none'] as const).map((d) => <option key={d} value={d}>{t(`tasks.due.${d}`)}</option>)}
          </Select>
          <Select k="blocked" label={t('task.blocked')}><option value="blocked">{t('tasks.blockedOnly')}</option><option value="unblocked">{t('tasks.notBlocked')}</option></Select>
          <Select k="milestone" label={t('task.milestone')}>{milestones.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}</Select>
          <Select k="release" label={t('task.release')}>{releases.map((r) => <option key={r.id} value={r.id}>{r.version}</option>)}</Select>
          <Select k="lesson" label={t('task.lesson')}><option value="any">{t('tasks.anyLesson')}</option>{lessons.map((l) => <option key={l.id} value={l.id}>{l.title}</option>)}</Select>
        </div>
        {filtering && <div className="mt-3"><Button size="sm" onClick={() => { setQ(''); setF(BLANK) }}>{t('tasks.clearFilters')}</Button></div>}
      </details>

      <p className="small muted" aria-live="polite">{t('tasks.count', { shown: shown.length, total: tasks.length })}</p>
      {shown.length ? (
        <div className="space-y-2">{shown.map((x) => <TaskRow key={x.id} task={x} onOpen={openTask} showOverdue={project.settings.showOverdue} />)}</div>
      ) : (
        <EmptyState icon={ListChecks} title={filtering ? t('tasks.noMatch') : t('tasks.empty')} action={<Button variant="primary" onClick={() => openNewTask()}>{t('task.add')}</Button>} />
      )}
    </div>
  )
}
