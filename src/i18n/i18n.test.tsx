import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { MemoryRouter } from 'react-router-dom'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { Header } from '@/components/layout/Header'
import { LanguageMenu } from '@/components/layout/LanguageMenu'
import { Code } from '@/components/ui/Bits'
import { FeedbackProvider } from '@/components/ui/Feedback'
import { LESSON_STATUSES, NOTE_TYPES, PRERELEASE_KINDS, PRIORITIES, PROJECT_TYPES, RELEASE_STATUSES, TASK_STATUSES } from '@/domain/schemas'
import i18n, { LOCALES, en, normalizeLocale, setLanguage, translations, type LocaleId } from '@/i18n'
import { PrefsProvider } from '@/lib/prefs'

beforeEach(async () => {
  await setLanguage('en-US')
})

const placeholders = (s: string) => [...s.matchAll(/\{\{\s*(\w+)\s*\}\}/g)].map((m) => m[1]).sort()
const RTL: LocaleId[] = ['he', 'ar']

/** Values that are legitimately identical to English: the brand name, abbreviations and international loanwords. */
const SAME_AS_ENGLISH: Record<string, string[]> = {
  he: ['app.name', 'cheat.tab.pl', 'cheat.layer.framework'],
  ar: ['app.name', 'cheat.tab.pl'],
  de: ['app.name', 'common.name', 'common.status', 'common.tags', 'nav.dashboard', 'nav.roadmap', 'nav.releases', 'search.kind.roadmap', 'search.kind.release', 'priority.normal', 'cheat.tab.pl', 'cheat.tab', 'cheat.tools', 'cheat.layer.framework', 'projectSettings.releases', 'projectSettings.snapshots', 'task.release', 'overview.board', 'notes.linkCount', 'release.title', 'release.version', 'release.name', 'prerelease.alpha', 'prerelease.beta', 'prerelease.rc'],
  fr: ['app.name', 'common.description', 'common.notes', 'common.type', 'nav.notes', 'search.kind.note', 'cheat.tab.pl', 'cheat.layer.framework', 'settings.motion', 'trash.kind.note', 'notes.edit', 'learning.minutes', 'learning.sessions', 'prerelease.alpha'],
  it: ['app.name', 'nav.dashboard', 'nav.roadmap', 'search.kind.roadmap', 'search.kind.release', 'cheat.tab.pl', 'cheat.layer.framework', 'task.milestone', 'task.release', 'noteType.idea', 'learning.minutes', 'release.title', 'release.checklist', 'prerelease.alpha', 'prerelease.beta', 'prerelease.rc'],
  es: ['app.name', 'priority.normal', 'cheat.tab.pl', 'cheat.layer.framework', 'icon.color', 'noteType.idea', 'learning.minutes', 'prerelease.beta'],
  ru: ['app.name']
}

describe('locale registry', () => {
  it('lists the eight supported locales with standard identifiers and directions', () => {
    expect(LOCALES.map((l) => l.id)).toEqual(['he', 'ar', 'en-US', 'en-GB', 'de', 'fr', 'it', 'es', 'ru'])
    for (const l of LOCALES) {
      expect(l.language).toMatch(/^[a-z]{2}$/) // ISO 639-1
      if (l.region) expect(l.region).toMatch(/^[A-Z]{2}$/) // ISO 3166-1 alpha-2
      expect(l.dir).toBe(RTL.includes(l.id) ? 'rtl' : 'ltr')
      expect(() => new Intl.DateTimeFormat(l.intl)).not.toThrow() // valid BCP 47
      expect(l.flag).toBeTruthy()
    }
    expect(LOCALES.filter((l) => l.variant).map((l) => l.id)).toEqual(['en-US', 'en-GB']) // only regional variants show a region
  })

  it('normalizes legacy and regional values', () => {
    expect(normalizeLocale('en')).toBe('en-US') // saved by v0.1.0
    expect(normalizeLocale('he')).toBe('he')
    expect(normalizeLocale('he-IL')).toBe('he')
    expect(normalizeLocale('ar-SA')).toBe('ar')
    expect(normalizeLocale('en-gb')).toBe('en-GB')
    expect(normalizeLocale('de-DE')).toBe('de')
    expect(normalizeLocale('pt')).toBe('en-US')
    expect(normalizeLocale(null)).toBe('en-US')
  })
})

describe('translations', () => {
  const others = LOCALES.map((l) => l.id).filter((id) => id !== 'en-US' && id !== 'en-GB')

  it.each(others)('%s has exactly the same keys and placeholders as English, none empty', (id) => {
    const tr = translations[id]
    expect(Object.keys(tr).sort()).toEqual(Object.keys(en).sort())
    for (const [k, v] of Object.entries(tr)) {
      expect(v.trim(), `${id}:${k}`).not.toBe('')
      expect(placeholders(v), `${id}:${k}`).toEqual(placeholders(en[k]))
    }
  })

  it.each(others)('%s has no leftover English placeholder text', (id) => {
    const allowed = new Set(SAME_AS_ENGLISH[id])
    const same = Object.keys(en).filter((k) => translations[id][k] === en[k] && /[A-Za-z]/.test(en[k]) && !allowed.has(k))
    expect(same).toEqual([])
  })

  it('English (UK) only overrides spelling and keeps every key', () => {
    expect(Object.keys(translations['en-GB']).sort()).toEqual(Object.keys(en).sort())
    const changed = Object.keys(en).filter((k) => translations['en-GB'][k] !== en[k])
    expect(changed.length).toBeGreaterThan(0)
    expect(changed.length).toBeLessThan(15)
    expect(translations['en-GB']['project.accent']).toBe('Accent colour')
  })

  it('has labels for every enum value used through dynamic keys in every locale', () => {
    const groups: Array<[string, readonly string[]]> = [
      ['status', TASK_STATUSES], ['priority', PRIORITIES], ['projectType', PROJECT_TYPES], ['noteType', NOTE_TYPES],
      ['releaseStatus', RELEASE_STATUSES], ['prerelease', PRERELEASE_KINDS], ['lessonStatus', LESSON_STATUSES],
      ['milestoneStatus', ['planned', 'in_progress', 'completed']], ['lessonOutcome', ['complete', 'needs_review', 'in_progress']],
      ['search.kind', ['project', 'task', 'roadmap', 'lesson', 'note', 'release', 'cheat']], ['trash.kind', ['project', 'task', 'note']],
      ['import.mode', ['copy', 'merge', 'replace']], ['snapshots.reason', ['roadmap-replace', 'learning-replace', 'import-replace', 'permanent-delete', 'manual']],
    ]
    for (const l of LOCALES) for (const [ns, values] of groups) for (const v of values) expect(translations[l.id][`${ns}.${v}`], `${l.id} ${ns}.${v}`).toBeTruthy()
  })

  it('uses the exact Kanban column names in English and translated ones elsewhere', () => {
    expect(['todo', 'in_progress', 'completed'].map((s) => en[`status.${s}`])).toEqual(['To do', 'In progress', 'Completed'])
    expect(translations.fr['status.todo']).toBe('À faire')
    expect(translations.he['status.in_progress']).toBe('בתהליך')
  })
})

describe('switching locales and direction', () => {
  it.each(LOCALES)('switches to $id immediately: document language and direction follow', async (l) => {
    await setLanguage(l.id)
    expect(document.documentElement.lang).toBe(l.id)
    expect(document.documentElement.dir).toBe(l.dir)
    expect(i18n.t('nav.tasks')).toBe(translations[l.id]['nav.tasks'])
    expect(localStorage.getItem('ca.lang')).toBe(l.id)
  })

  it('flips between LTR and RTL and back', async () => {
    for (const id of ['he', 'en-GB', 'ar', 'de', 'he', 'es'] as const) {
      await setLanguage(id)
      expect(document.documentElement.dir).toBe(RTL.includes(id) ? 'rtl' : 'ltr')
    }
  })

  it('keeps code, commands, URLs, IDs and JSON left-to-right inside RTL text', async () => {
    for (const id of ['he', 'ar'] as const) {
      await setLanguage(id)
      const { unmount } = render(<p dir="rtl"><Code>git commit -m "x"</Code></p>)
      expect(screen.getByText('git commit -m "x"')).toHaveAttribute('dir', 'ltr')
      unmount()
    }
  })

  it('applies Noto Sans Arabic only for Arabic through the document language', async () => {
    const css = readFileSync(join(process.cwd(), 'src/index.css'), 'utf8')
    expect(css).toMatch(/:root\[lang\^='ar'\][^}]*Noto Sans Arabic Variable/)
    expect(css).toMatch(/:root\[lang\^='he'\][^}]*Heebo Variable/)
    expect(css).toMatch(/--font-ui: 'Inter Variable'/)
    expect(css).toContain("'JetBrains Mono Variable'")
  })
})

describe('language selector', () => {
  const setup = () =>
    render(<PrefsProvider><FeedbackProvider><MemoryRouter initialEntries={['/settings']}><Header onSearch={() => {}} /></MemoryRouter></FeedbackProvider></PrefsProvider>)

  it('is a labelled menu button with flags that are purely decorative', async () => {
    const user = userEvent.setup()
    render(<LanguageMenu />)
    const button = screen.getByRole('button', { name: 'Language: English (US)' })
    expect(button).toHaveAttribute('aria-haspopup', 'menu')
    expect(button).toHaveAttribute('aria-expanded', 'false')
    await user.click(button)
    expect(button).toHaveAttribute('aria-expanded', 'true')
    const menu = screen.getByRole('menu', { name: 'Language' })
    const items = within(menu).getAllByRole('menuitemradio')
    expect(items.map((i) => i.textContent)).toEqual(['עברית', 'العربية', 'English (US)', 'English (UK)', 'Deutsch', 'Français', 'Italiano', 'Español', 'Русский'])
    expect(items.filter((i) => i.getAttribute('aria-checked') === 'true').map((i) => i.textContent)).toEqual(['English (US)'])
    for (const img of menu.querySelectorAll('img')) {
      expect(img).toHaveAttribute('alt', '')
      expect(img).toHaveAttribute('aria-hidden', 'true')
    }
    expect(menu.textContent).not.toMatch(/[\u{1F1E6}-\u{1F1FF}]/u) // no flag emoji
  })

  it('works with the keyboard: open, move, choose, Escape and focus return', async () => {
    const user = userEvent.setup()
    render(<LanguageMenu />)
    const button = screen.getByRole('button', { name: /Language/ })
    button.focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('menuitemradio', { name: 'English (US)' })).toHaveFocus()
    await user.keyboard('{ArrowDown}')
    expect(screen.getByRole('menuitemradio', { name: 'English (UK)' })).toHaveFocus()
    await user.keyboard('{End}')
    expect(screen.getByRole('menuitemradio', { name: 'Русский' })).toHaveFocus()
    await user.keyboard('{Home}')
    expect(screen.getByRole('menuitemradio', { name: 'עברית' })).toHaveFocus()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(button).toHaveFocus()

    await user.keyboard('{ArrowDown}')
    await user.keyboard('{ArrowUp}{ArrowUp}')
    await user.keyboard('{Enter}')
    expect(document.documentElement.lang).toBe('he') // wrapped from English (US) up to Hebrew
    expect(document.documentElement.dir).toBe('rtl')
  })

  it('switches the whole header language and persists the choice', async () => {
    const user = userEvent.setup()
    setup()
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Language/ }))
    await user.click(screen.getByRole('menuitemradio', { name: 'Deutsch' }))
    expect(document.documentElement.dir).toBe('ltr')
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sprache: Deutsch' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Sprache/ }))
    await user.click(screen.getByRole('menuitemradio', { name: 'العربية' }))
    expect(document.documentElement.dir).toBe('rtl')
    expect(screen.getByRole('link', { name: 'لوحة التحكم' })).toBeInTheDocument()
    expect(localStorage.getItem('ca.lang')).toBe('ar')
  })
})
