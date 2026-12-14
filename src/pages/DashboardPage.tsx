import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Archive, ArchiveRestore, FolderPlus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { BackupReminder } from '@/components/projects/BackupReminder'
import { ProjectIcon } from '@/components/projects/ProjectIcon'
import { Button } from '@/components/ui/Button'
import { EmptyState, ProgressBar, Skeleton } from '@/components/ui/Bits'
import { useToast } from '@/components/ui/Feedback'
import { unarchiveProject } from '@/db/projects'
import { restoreFromTrash, trashProject } from '@/db/trash'
import { taskStats } from '@/domain/helpers'
import type { Project, Task } from '@/domain/schemas'
import { relativeTime, todayLocal } from '@/lib/dates'
import { useAllTasks, useProjects } from '@/lib/hooks'

function ProjectCard({ project, tasks }: { project: Project; tasks: Task[] }) {
  const { t, i18n } = useTranslation()
  const s = taskStats(tasks)
  const tech = (project.technologies.length ? project.technologies : project.languages).slice(0, 3)
  return (
    <Link to={`/p/${project.id}`} className="card flex flex-col gap-3" style={{ color: 'var(--text)', textDecoration: 'none' }}>
      <div className="flex items-center gap-3">
        <ProjectIcon project={project} />
        <h3 className="truncate">{project.name}</h3>
      </div>
      <p className="muted line-clamp-2 min-h-10">{project.description || t('dashboard.noDescription')}</p>
      <div className="flex min-h-[22px] flex-wrap gap-1.5">
        {tech.map((x) => <span key={x} className="chip">{x}</span>)}
      </div>
      <ProgressBar value={s.percent} />
      <div className="small muted flex items-center justify-between">
        <span>{t('dashboard.openBlocked', { open: s.open, blocked: s.blocked })}</span>
        <span>{project.lastOpenedAt ? relativeTime(project.lastOpenedAt, i18n.language) : t('dashboard.neverOpened')}</span>
      </div>
    </Link>
  )
}

export default function DashboardPage({ archive }: { archive?: boolean }) {
  const { t } = useTranslation()
  const nav = useNavigate()
  const toast = useToast()
  const projects = useProjects()
  const tasks = useAllTasks()
  const today = todayLocal()

  const byProject = useMemo(() => {
    const m = new Map<string, Task[]>()
    for (const x of tasks) {
      const list = m.get(x.projectId)
      if (list) list.push(x)
      else m.set(x.projectId, [x])
    }
    return m
  }, [tasks])

  if (projects === undefined) {
    return <div className="grid grid-cols-3 gap-4 p-6">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-48" />)}</div>
  }

  if (archive) {
    const archived = projects.filter((p) => p.archived)
    return (
      <div className="space-y-4 p-6">
        {!archived.length && <EmptyState icon={Archive} title={t('archive.empty')} hint={t('archive.hint')} />}
        {archived.map((p) => (
          <div key={p.id} className="card flex items-center gap-3">
            <ProjectIcon project={p} />
            <div className="min-w-0 flex-1">
              <h3 className="truncate">{p.name}</h3>
              <p className="small muted truncate">{p.description}</p>
            </div>
            <Button onClick={async () => { await unarchiveProject(p.id); toast(t('project.restored')) }}>
              <ArchiveRestore size={16} aria-hidden /> {t('common.restore')}
            </Button>
            <Button variant="ghost" onClick={async () => {
              const id = await trashProject(p.id)
              toast(t('project.movedToTrash'), { action: { label: t('common.undo'), onClick: () => void restoreFromTrash(id) } })
            }}>
              <Trash2 size={16} aria-hidden /> {t('project.delete')}
            </Button>
          </div>
        ))}
      </div>
    )
  }

  const active = projects.filter((p) => !p.archived)
  const all = active.flatMap((p) => byProject.get(p.id) ?? [])
  const totals = {
    projects: active.length,
    open: all.filter((x) => x.status !== 'completed').length,
    blocked: all.filter((x) => x.blocked && x.status !== 'completed').length,
    today: all.filter((x) => x.dueDate === today && x.status !== 'completed').length,
  }
  const recent = [...active].sort((a, b) => (b.lastOpenedAt ?? '').localeCompare(a.lastOpenedAt ?? '') || b.updatedAt.localeCompare(a.updatedAt)).slice(0, 12)

  return (
    <div className="space-y-6 p-6">
      {!active.length ? (
        <EmptyState icon={FolderPlus} title={t('dashboard.empty')} hint={t('dashboard.emptyHint')} action={<Button variant="primary" onClick={() => nav('/new')}>{t('project.new')}</Button>} />
      ) : (
        <>
          <BackupReminder />
          <section aria-label={t('dashboard.summary')} className="grid grid-cols-4 gap-4">
            {([['projects', totals.projects], ['open', totals.open], ['blocked', totals.blocked], ['today', totals.today]] as const).map(([k, v]) => (
              <div key={k} className="panel">
                <p className="small muted">{t(`dashboard.stat.${k}`)}</p>
                <p className="text-2xl font-semibold tabular-nums">{v}</p>
              </div>
            ))}
          </section>
          <section aria-labelledby="recent-h">
            <h2 id="recent-h" className="mb-3">{t('dashboard.recent')}</h2>
            <div className="grid grid-cols-3 gap-4">
              {recent.map((p) => <ProjectCard key={p.id} project={p} tasks={byProject.get(p.id) ?? []} />)}
            </div>
          </section>
        </>
      )}
    </div>
  )
}
