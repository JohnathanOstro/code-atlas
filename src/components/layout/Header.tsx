import { Link, useLocation, useMatch } from 'react-router-dom'
import { LayoutDashboard, Moon, Search, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, IconButton, LinkButton } from '@/components/ui/Button'
import { ProjectIcon } from '@/components/projects/ProjectIcon'
import { setLanguage } from '@/i18n'
import { useProject } from '@/lib/hooks'
import { usePrefs } from '@/lib/prefs'

const SECTIONS: Record<string, string> = { '': 'overview', roadmap: 'roadmap', tasks: 'tasks', learning: 'learning', cheatsheet: 'cheatSheet', notes: 'notes', releases: 'releases', settings: 'projectSettings' }
const PAGES: Record<string, string> = { '/': 'dashboard', '/archive': 'archive', '/new': 'newProject', '/settings': 'settings', '/cheatsheet': 'globalCheatSheet', '/trash': 'trash' }

export const isMac = () => typeof navigator !== 'undefined' && /mac/i.test(navigator.platform)

export function Header({ onSearch }: { onSearch: () => void }) {
  const { t, i18n } = useTranslation()
  const { pathname } = useLocation()
  const projectId = useMatch('/p/:projectId/*')?.params.projectId
  const project = useProject(projectId)
  const { theme, setTheme } = usePrefs()
  const other = i18n.language === 'he' ? 'en' : 'he'
  const section = SECTIONS[pathname.split('/')[3] ?? ''] ?? 'overview'

  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b px-6">
      {pathname !== '/' && (
        <LinkButton to="/">
          <LayoutDashboard size={18} aria-hidden />
          {t('nav.dashboard')}
        </LinkButton>
      )}
      {projectId && project ? (
        <div className="flex min-w-0 items-center gap-3">
          <ProjectIcon project={project} />
          <h1 className="truncate">
            <Link to={`/p/${project.id}`} style={{ color: 'inherit', textDecoration: 'none' }}>{project.name}</Link>
            <span className="muted font-normal"> / {t(`nav.${section}`)}</span>
          </h1>
        </div>
      ) : (
        <h1>{t(`nav.${PAGES[pathname] ?? 'dashboard'}`)}</h1>
      )}
      <div className="ms-auto flex items-center gap-2">
        <Button onClick={onSearch} aria-label={t('search.open')} className="min-w-44 justify-between">
          <span className="flex items-center gap-2 muted"><Search size={16} aria-hidden />{t('search.placeholder')}</span>
          <kbd className="small muted">{isMac() ? '⌘K' : 'Ctrl+K'}</kbd>
        </Button>
        <Button onClick={() => setLanguage(other)} lang={other} aria-label={t('settings.switchLanguage')}>
          {other === 'he' ? 'עברית' : 'English'}
        </Button>
        <IconButton label={theme === 'dark' ? t('settings.themeLight') : t('settings.themeDark')} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
          {theme === 'dark' ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
        </IconButton>
      </div>
    </header>
  )
}
