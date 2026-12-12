import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCheck, NotebookPen, Plus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useProjectCtx } from '@/components/projects/ProjectContext'
import { NoteDialog } from '@/components/projects/NoteDialog'
import { Button } from '@/components/ui/Button'
import { EmptyState, Field, ProgressBar, Section } from '@/components/ui/Bits'
import { useToast } from '@/components/ui/Feedback'
import { KanbanBoard } from '@/components/tasks/KanbanBoard'
import { TaskRow, describeActivity } from '@/components/tasks/TaskParts'
import { updateProject } from '@/db/projects'
import { activeMilestone, buildRoadmapView, isOpen, sortByPriority, taskStats } from '@/domain/helpers'
import { PROJECT_TYPES, type Project, type ProjectType } from '@/domain/schemas'
import { formatDateTime, todayLocal } from '@/lib/dates'
import { useActivity, useMilestones, useNotes, useTasks } from '@/lib/hooks'
import { errorMessage, isHttpUrl, splitList } from '@/lib/utils'

function DetailsSection({ project }: { project: Project }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [f, setF] = useState({
    description: project.description ?? '', goal: project.goal ?? '', type: project.type as ProjectType, languages: project.languages.join(', '),
    technologies: project.technologies.join(', '), tools: project.tools.join(', '), localPath: project.localPath ?? '', repoUrl: project.repoUrl ?? '',
  })
  const [err, setErr] = useState('')
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((s) => ({ ...s, [k]: v }))
  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (f.repoUrl.trim() && !isHttpUrl(f.repoUrl.trim())) return setErr(t('project.badUrl'))
    setErr('')
    try {
      await updateProject(project.id, {
        description: f.description || undefined, goal: f.goal || undefined, type: f.type, languages: splitList(f.languages), technologies: splitList(f.technologies),
        tools: splitList(f.tools), localPath: f.localPath || undefined, repoUrl: f.repoUrl.trim() || undefined,
      })
      toast(t('common.saved'), { kind: 'success' })
    } catch (er) {
      toast(errorMessage(er), { kind: 'error' })
    }
  }
  return (
    <Section title={t('overview.details')}>
      <form onSubmit={save} className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="label">{t('project.name')}</span>
            <p className="flex h-9 items-center font-medium">{project.name}</p>
          </div>
          <Field label={t('project.type')}>
            <select className="input" value={f.type} onChange={(e) => set('type', e.target.value as ProjectType)}>
              {PROJECT_TYPES.map((x) => <option key={x} value={x}>{t(`projectType.${x}`)}</option>)}
            </select>
          </Field>
          <Field label={t('common.description')} className="col-span-2"><textarea className="input" value={f.description} onChange={(e) => set('description', e.target.value)} /></Field>
          <Field label={t('project.goal')} className="col-span-2"><input className="input" value={f.goal} onChange={(e) => set('goal', e.target.value)} /></Field>
          <Field label={t('project.languages')} hint={t('common.commaSeparated')}><input className="input" value={f.languages} onChange={(e) => set('languages', e.target.value)} /></Field>
          <Field label={t('project.technologies')} hint={t('common.commaSeparated')}><input className="input" value={f.technologies} onChange={(e) => set('technologies', e.target.value)} /></Field>
          <Field label={t('project.tools')} hint={t('common.commaSeparated')}><input className="input" value={f.tools} onChange={(e) => set('tools', e.target.value)} /></Field>
          <Field label={t('project.repoUrl')} error={err}><input className="input code" dir="ltr" value={f.repoUrl} aria-invalid={!!err} onChange={(e) => set('repoUrl', e.target.value)} /></Field>
          <Field label={t('project.localPath')} className="col-span-2"><input className="input code" dir="ltr" value={f.localPath} onChange={(e) => set('localPath', e.target.value)} /></Field>
        </div>
        <div className="flex justify-end"><Button variant="primary" type="submit">{t('common.save')}</Button></div>
      </form>
    </Section>
  )
}

export default function OverviewPage() {
  const { t, i18n } = useTranslation()
  const { project, openTask, openNewTask } = useProjectCtx()
  const tasks = useTasks(project.id)
  const milestones = useMilestones(project.id)
  const notes = useNotes(project.id)
  const activity = useActivity(project.id, undefined, 8)
  const [noteOpen, setNoteOpen] = useState(false)
  const [next, setNext] = useState(project.nextAction ?? '')
  const today = todayLocal()

  const stats = taskStats(tasks)
  const active = activeMilestone(buildRoadmapView(milestones, tasks))
  const suggested = useMemo(() => sortByPriority(tasks.filter((x) => isOpen(x) && !x.blocked))[0], [tasks])
  const dueToday = tasks.filter((x) => x.dueDate === today && isOpen(x))
  const recentNotes = [...notes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 3)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="sr-only">{t('nav.overview')}</h2>
        <div className="flex gap-2">
          <Button variant="primary" onClick={() => openNewTask()}><Plus size={18} aria-hidden />{t('task.add')}</Button>
          <Button onClick={() => setNoteOpen(true)}><NotebookPen size={18} aria-hidden />{t('notes.create')}</Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2"><DetailsSection project={project} /></div>
        <Section title={t('overview.status')}>
          <div className="space-y-4">
            <ProgressBar value={stats.percent} label={t('overview.progress')} />
            <dl className="grid grid-cols-3 gap-2 text-center">
              {([['open', stats.open], ['blocked', stats.blocked], ['completed', stats.completed]] as const).map(([k, v]) => (
                <div key={k} className="rounded-xl bg-elevated p-2">
                  <dd className="text-xl font-semibold tabular-nums">{v}</dd>
                  <dt className="small muted">{t(`overview.count.${k}`)}</dt>
                </div>
              ))}
            </dl>
            <div>
              <span className="label">{t('overview.activeMilestone')}</span>
              <p className="font-medium">{active ? active.milestone.title : t('common.none')}</p>
            </div>
            <Field label={t('overview.nextAction')} hint={!next && suggested ? t('overview.suggested', { title: suggested.title }) : undefined}>
              <input className="input" value={next} onChange={(e) => setNext(e.target.value)} onBlur={() => next !== (project.nextAction ?? '') && updateProject(project.id, { nextAction: next.trim() || undefined })} />
            </Field>
          </div>
        </Section>
      </div>

      <Section title={t('overview.board')}>
        <KanbanBoard tasks={tasks} onOpen={openTask} showOverdue={project.settings.showOverdue} />
      </Section>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 space-y-4">
          <Section title={t('overview.dueToday')}>
            {dueToday.length ? <div className="space-y-2">{dueToday.map((x) => <TaskRow key={x.id} task={x} onOpen={openTask} showOverdue={project.settings.showOverdue} />)}</div> : <EmptyState icon={CheckCheck} title={t('overview.dueTodayEmpty')} />}
          </Section>
          <Section title={t('overview.recentNotes')} action={<Link to={`/p/${project.id}/notes`} className="small">{t('overview.allNotes')}</Link>}>
            {recentNotes.length ? (
              <ul className="space-y-2">
                {recentNotes.map((n) => (
                  <li key={n.id}>
                    <Link to={`/p/${project.id}/notes?note=${n.id}`} className="card block" style={{ color: 'var(--text)', textDecoration: 'none' }}>
                      <span className="chip mb-1">{t(`noteType.${n.type}`)}</span>
                      <span className="block font-medium">{n.title}</span>
                      <span className="small muted line-clamp-1">{n.body}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : <EmptyState icon={NotebookPen} title={t('overview.noNotes')} action={<Button onClick={() => setNoteOpen(true)}>{t('notes.create')}</Button>} />}
          </Section>
        </div>
        <Section title={t('overview.activity')}>
          <ul className="space-y-2 small">
            {activity.map((a) => (
              <li key={a.id}>
                <span className="block"><strong>{String(a.data?.title ?? '')}</strong> {describeActivity(t, a)}</span>
                <time className="muted" dateTime={a.at}>{formatDateTime(a.at, i18n.language)}</time>
              </li>
            ))}
            {!activity.length && <li className="muted">{t('overview.noActivity')}</li>}
          </ul>
        </Section>
      </div>
      <NoteDialog open={noteOpen} projectId={project.id} onClose={() => setNoteOpen(false)} />
    </div>
  )
}
