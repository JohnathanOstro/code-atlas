import { useState } from 'react'
import { Link, useLocation, useMatch, useNavigate } from 'react-router-dom'
import { Archive, BookMarked, PanelLeftClose, PanelLeftOpen, Plus, Search, Settings, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, IconButton } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Feedback'
import { ProjectIcon } from '@/components/projects/ProjectIcon'
import { archiveProject, unarchiveProject } from '@/db/projects'
import { restoreFromTrash, trashProject } from '@/db/trash'
import { usePrefs } from '@/lib/prefs'
import { useProjects } from '@/lib/hooks'

export function Sidebar() {
  const { t } = useTranslation()
  const nav = useNavigate()
  const toast = useToast()
  const { pathname } = useLocation()
  const { collapsed, toggleSidebar } = usePrefs()
  const activeId = useMatch('/p/:projectId/*')?.params.projectId
  const projects = useProjects()
  const [q, setQ] = useState('')

  const active = (projects ?? []).filter((p) => !p.archived)
  const shown = active.filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase())).sort((a, b) => a.name.localeCompare(b.name))
  const archivedCount = (projects ?? []).length - active.length

  async function doArchive(id: string) {
    await archiveProject(id)
    if (activeId === id) nav('/')
    toast(t('project.archived'), { action: { label: t('common.undo'), onClick: () => void unarchiveProject(id) } })
  }
  async function doDelete(id: string) {
    const trashId = await trashProject(id)
    if (activeId === id) nav('/')
    toast(t('project.movedToTrash'), { action: { label: t('common.undo'), onClick: () => void restoreFromTrash(trashId) } })
  }

  const footer: Array<{ to: string; label: string; icon: typeof Archive; badge?: number }> = [
    { to: '/archive', label: t('nav.archive'), icon: Archive, badge: archivedCount || undefined },
    { to: '/cheatsheet', label: t('nav.globalCheatSheet'), icon: BookMarked },
    { to: '/trash', label: t('nav.trash'), icon: Trash2 },
    { to: '/settings', label: t('nav.settings'), icon: Settings },
  ]

  return (
    <aside className="sidebar" data-collapsed={collapsed} aria-label={t('sidebar.label')}>
      <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b px-3">
        {!collapsed && (
          <Link to="/" className="truncate font-semibold" style={{ color: 'var(--text)', textDecoration: 'none' }}>
            {t('app.name')}
          </Link>
        )}
        <IconButton label={collapsed ? t('sidebar.expand') : t('sidebar.collapse')} onClick={toggleSidebar} aria-expanded={!collapsed}>
          {collapsed ? <PanelLeftOpen size={18} className="rtl:-scale-x-100" aria-hidden /> : <PanelLeftClose size={18} className="rtl:-scale-x-100" aria-hidden />}
        </IconButton>
      </div>

      <div className="space-y-2 p-3">
        <Button variant="primary" className={collapsed ? 'btn-icon w-full' : 'w-full'} aria-label={t('project.new')} title={t('project.new')} onClick={() => nav('/new')}>
          <Plus size={18} aria-hidden />
          <span className="hide-collapsed">{t('project.new')}</span>
        </Button>
        {!collapsed && (
          <label className="relative block">
            <span className="sr-only">{t('sidebar.search')}</span>
            <Search size={16} aria-hidden className="pointer-events-none absolute start-3 top-2.5 muted" />
            <input type="search" className="input ps-9" placeholder={t('sidebar.search')} value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
        )}
      </div>

      <nav className="min-h-0 flex-1 space-y-0.5 overflow-auto px-2" aria-label={t('sidebar.projects')}>
        {projects === undefined && !collapsed && <div className="skeleton mx-1 h-11" />}
        {shown.map((p) => (
          <div key={p.id} className="row" data-active={activeId === p.id}>
            <Link to={`/p/${p.id}`} className="flex min-w-0 flex-1 items-center gap-2.5 self-stretch" style={{ color: 'var(--text)', textDecoration: 'none' }} aria-current={activeId === p.id ? 'page' : undefined} title={collapsed ? p.name : undefined}>
              <ProjectIcon project={p} />
              <span className="hide-collapsed truncate">{p.name}</span>
            </Link>
            <div className="row-actions">
              <IconButton size="sm" label={t('project.archive')} onClick={() => doArchive(p.id)}><Archive size={16} aria-hidden /></IconButton>
              <IconButton size="sm" label={t('project.delete')} onClick={() => doDelete(p.id)}><Trash2 size={16} aria-hidden /></IconButton>
            </div>
          </div>
        ))}
        {projects && !shown.length && !collapsed && <p className="small muted px-3 py-2">{q ? t('sidebar.noMatch') : t('sidebar.empty')}</p>}
      </nav>

      <div className="space-y-0.5 border-t p-2">
        {footer.map(({ to, label, icon: Icon, badge }) => (
          <Link key={to} to={to} className="row" data-active={pathname === to} aria-current={pathname === to ? 'page' : undefined} style={{ color: 'var(--text)', textDecoration: 'none' }} title={collapsed ? label : undefined}>
            <Icon size={18} aria-hidden className="mx-[5px] shrink-0 muted" />
            <span className="hide-collapsed flex-1 truncate">{label}</span>
            {badge && !collapsed ? <span className="chip">{badge}</span> : null}
          </Link>
        ))}
      </div>
    </aside>
  )
}
