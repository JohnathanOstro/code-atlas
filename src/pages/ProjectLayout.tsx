import { useCallback, useMemo, useState } from 'react'
import { NavLink, Outlet, useParams, useSearchParams } from 'react-router-dom'
import { FolderX } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useEffect } from 'react'
import { LinkButton } from '@/components/ui/Button'
import { EmptyState, Skeleton } from '@/components/ui/Bits'
import { ProjectCtx } from '@/components/projects/ProjectContext'
import { NewTaskDialog } from '@/components/tasks/NewTaskDialog'
import { TaskPanel } from '@/components/tasks/TaskPanel'
import { touchProject } from '@/db/projects'
import type { NewTaskInput } from '@/db/tasks'
import { useProject } from '@/lib/hooks'

const TABS = [
  ['', 'overview'], ['roadmap', 'roadmap'], ['tasks', 'tasks'], ['learning', 'learning'],
  ['cheatsheet', 'cheatSheet'], ['notes', 'notes'], ['releases', 'releases'], ['settings', 'projectSettings'],
] as const

export default function ProjectLayout() {
  const { t } = useTranslation()
  const { projectId = '' } = useParams()
  const project = useProject(projectId)
  const [sp, setSp] = useSearchParams()
  const [preset, setPreset] = useState<Partial<NewTaskInput> | null>(null)

  useEffect(() => {
    void touchProject(projectId)
  }, [projectId])

  const openTask = useCallback(
    (id: string | null) =>
      setSp((prev) => {
        const n = new URLSearchParams(prev)
        if (id) n.set('task', id)
        else n.delete('task')
        return n
      }),
    [setSp],
  )
  const ctx = useMemo(() => (project ? { project, openTask, openNewTask: (p: Partial<NewTaskInput> = {}) => setPreset(p) } : null), [project, openTask])

  if (project === undefined) return <div className="p-6"><Skeleton className="h-24" /></div>
  if (project === null || !ctx) {
    return (
      <div className="p-6">
        <EmptyState icon={FolderX} title={t('project.notFound')} action={<LinkButton to="/" variant="primary">{t('nav.dashboard')}</LinkButton>} />
      </div>
    )
  }
  return (
    <ProjectCtx.Provider value={ctx}>
      <nav aria-label={t('project.sections')} className="flex gap-1 overflow-x-auto border-b px-6">
        {TABS.map(([path, key]) => (
          <NavLink key={key} to={`/p/${project.id}${path ? `/${path}` : ''}`} end={path === ''} className="tab">
            {t(`nav.${key}`)}
          </NavLink>
        ))}
      </nav>
      <div className="p-6">
        <Outlet />
      </div>
      <TaskPanel taskId={sp.get('task')} projectId={project.id} onClose={() => openTask(null)} />
      <NewTaskDialog
        projectId={project.id}
        preset={preset}
        onClose={() => setPreset(null)}
        onCreated={(task) => project.settings.openPanelOnCreate && openTask(task.id)}
      />
    </ProjectCtx.Provider>
  )
}
