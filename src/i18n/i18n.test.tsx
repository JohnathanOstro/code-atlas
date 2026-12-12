import { MemoryRouter } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { Header } from '@/components/layout/Header'
import { Code } from '@/components/ui/Bits'
import { FeedbackProvider } from '@/components/ui/Feedback'
import { LESSON_STATUSES, NOTE_TYPES, PRERELEASE_KINDS, PRIORITIES, PROJECT_TYPES, RELEASE_STATUSES, TASK_STATUSES } from '@/domain/schemas'
import i18n, { en, he, setLanguage } from '@/i18n'
import { PrefsProvider } from '@/lib/prefs'

beforeEach(async () => {
  await setLanguage('en')
})

describe('language and direction', () => {
  it('switches direction immediately: Hebrew is RTL, English is LTR', async () => {
    await setLanguage('he')
    expect(document.documentElement.dir).toBe('rtl')
    expect(document.documentElement.lang).toBe('he')
    expect(i18n.t('status.in_progress')).toBe('בתהליך')
    await setLanguage('en')
    expect(document.documentElement.dir).toBe('ltr')
    expect(document.documentElement.lang).toBe('en')
    expect(i18n.t('status.in_progress')).toBe('In progress')
  })

  it('the header language button flips the whole interface and direction', async () => {
    const user = userEvent.setup()
    render(
      <PrefsProvider><FeedbackProvider><MemoryRouter initialEntries={['/settings']}><Header onSearch={() => {}} /></MemoryRouter></FeedbackProvider></PrefsProvider>,
    )
    expect(screen.getByRole('link', { name: 'Dashboard' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Switch language' }))
    expect(document.documentElement.dir).toBe('rtl')
    expect(screen.getByRole('link', { name: 'לוח הבקרה' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'החלפת שפה' }))
    expect(document.documentElement.dir).toBe('ltr')
    expect(localStorage.getItem('ca.lang')).toBe('en')
  })

  it('keeps code, commands, URLs and JSON left-to-right inside RTL text', async () => {
    await setLanguage('he')
    render(<p dir="rtl"><Code>git commit -m "x"</Code></p>)
    expect(screen.getByText('git commit -m "x"')).toHaveAttribute('dir', 'ltr')
  })

  it('has the same keys in English and Hebrew, none empty', () => {
    expect(Object.keys(he).sort()).toEqual(Object.keys(en).sort())
    for (const [k, v] of Object.entries(he)) expect(v.trim(), k).not.toBe('')
  })

  it('has labels for every enum value used through dynamic keys', () => {
    const groups: Array<[string, readonly string[]]> = [
      ['status', TASK_STATUSES], ['priority', PRIORITIES], ['projectType', PROJECT_TYPES], ['noteType', NOTE_TYPES],
      ['releaseStatus', RELEASE_STATUSES], ['prerelease', PRERELEASE_KINDS], ['lessonStatus', LESSON_STATUSES],
      ['milestoneStatus', ['planned', 'in_progress', 'completed']], ['lessonOutcome', ['complete', 'needs_review', 'in_progress']],
      ['search.kind', ['project', 'task', 'roadmap', 'lesson', 'note', 'release', 'cheat']], ['trash.kind', ['project', 'task', 'note']],
      ['import.mode', ['copy', 'merge', 'replace']],
    ]
    for (const [ns, values] of groups) for (const v of values) { expect(en[`${ns}.${v}`], `${ns}.${v}`).toBeTruthy(); expect(he[`${ns}.${v}`], `he ${ns}.${v}`).toBeTruthy() }
  })

  it('uses the exact Kanban column names in English', () => {
    expect(['todo', 'in_progress', 'completed'].map((s) => en[`status.${s}`])).toEqual(['To do', 'In progress', 'Completed'])
  })
})
