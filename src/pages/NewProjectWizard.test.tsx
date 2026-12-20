import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { FeedbackProvider } from '@/components/ui/Feedback'
import NewProjectWizard from '@/pages/NewProjectWizard'
import { setLanguage } from '@/i18n'
import { PrefsProvider } from '@/lib/prefs'
import { resetDb } from '@/test/helpers'

beforeEach(async () => {
  await resetDb()
  await setLanguage('en-US')
})

const setup = () =>
  render(
    <PrefsProvider>
      <FeedbackProvider>
        <MemoryRouter initialEntries={['/new']}>
          <Routes>
            <Route path="/new" element={<NewProjectWizard />} />
          </Routes>
        </MemoryRouter>
      </FeedbackProvider>
    </PrefsProvider>,
  )

describe('new project wizard', () => {
  it('has no project type picker on the first step, only on the second', async () => {
    const user = userEvent.setup()
    setup()
    await screen.findByLabelText(/Project name/)
    expect(screen.queryByLabelText('Project type')).not.toBeInTheDocument()
    expect(screen.queryByRole('combobox', { name: /Project type/ })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Accent color')).toBeInTheDocument()

    await user.type(screen.getByLabelText(/Project name/), 'Typed project')
    await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('heading', { name: 'Type and template' })).toBeInTheDocument()
    const group = screen.getByRole('group', { name: 'Project type' })
    const cli = screen.getByRole('button', { name: 'CLI tool' })
    expect(group).toContainElement(cli)
    expect(cli).toHaveAttribute('aria-pressed', 'false')
    await user.click(cli)
    expect(cli).toHaveAttribute('aria-pressed', 'true')
  })

  it('keeps the chosen type through to the review step', async () => {
    const user = userEvent.setup()
    setup()
    await user.type(await screen.findByLabelText(/Project name/), 'Review me')
    await user.click(screen.getByRole('button', { name: 'Next' }))
    await user.click(screen.getByRole('button', { name: 'Web app' }))
    for (let i = 0; i < 4; i++) await user.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('heading', { name: 'Review and create' })).toBeInTheDocument()
    expect(screen.getByText('Web app')).toBeInTheDocument()
  })
})
