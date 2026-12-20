import { useState } from 'react'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DatePicker } from '@/components/ui/DatePicker'
import { Modal } from '@/components/ui/Modal'
import { LOCALES, setLanguage } from '@/i18n'
import { todayLocal } from '@/lib/dates'

beforeEach(async () => {
  await setLanguage('en-US')
})

function Harness({ initial = '2026-12-17' }: { initial?: string }) {
  const [v, setV] = useState(initial)
  return (
    <>
      <DatePicker value={v} onChange={setV} />
      <output data-testid="value">{v}</output>
    </>
  )
}

const open = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole('button', { expanded: false }))
  return screen.getByRole('dialog')
}
const weekendFlags = (dialog: HTMLElement) => within(dialog).getAllByRole('columnheader').map((h) => h.getAttribute('data-weekend'))
const day = (dialog: HTMLElement, date: string) => dialog.querySelector<HTMLElement>(`[data-date="${date}"]`)!
const focused = () => document.activeElement?.getAttribute('data-date')

describe('weekend and first day of the week follow the interface language', () => {
  it('Hebrew: week starts on Sunday and the weekend is Friday and Saturday', async () => {
    await setLanguage('he')
    const user = userEvent.setup()
    render(<Harness />)
    const dialog = await open(user)
    expect(weekendFlags(dialog)).toEqual(['false', 'false', 'false', 'false', 'false', 'true', 'true'])
    const heads = within(dialog).getAllByRole('columnheader')
    expect(heads[0].getAttribute('aria-label')).toContain('ראשון')
    expect(heads[5].getAttribute('aria-label')).toContain('שישי')
    expect(heads[6].getAttribute('aria-label')).toContain('שבת')
    // 17 Dec 2026 is a Thursday: Friday 18 and Saturday 19 are weekend, Sunday 20 is not.
    expect(day(dialog, '2026-12-17')).toHaveAttribute('data-weekend', 'false')
    expect(day(dialog, '2026-12-18')).toHaveAttribute('data-weekend', 'true')
    expect(day(dialog, '2026-12-19')).toHaveAttribute('data-weekend', 'true')
    expect(day(dialog, '2026-12-20')).toHaveAttribute('data-weekend', 'false')
  })

  it('English (US): Sunday first, Saturday and Sunday are the weekend', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const dialog = await open(user)
    expect(weekendFlags(dialog)).toEqual(['true', 'false', 'false', 'false', 'false', 'false', 'true'])
    expect(within(dialog).getAllByRole('columnheader')[0].getAttribute('aria-label')).toBe('Sunday')
    expect(day(dialog, '2026-12-18')).toHaveAttribute('data-weekend', 'false')
    expect(day(dialog, '2026-12-19')).toHaveAttribute('data-weekend', 'true')
    expect(day(dialog, '2026-12-20')).toHaveAttribute('data-weekend', 'true')
  })

  it('English (UK) and other European locales start on Monday with a Saturday–Sunday weekend', async () => {
    for (const id of ['en-GB', 'de', 'fr', 'it', 'es'] as const) {
      await setLanguage(id)
      const user = userEvent.setup()
      const { unmount } = render(<Harness />)
      const dialog = await open(user)
      expect(weekendFlags(dialog), id).toEqual(['false', 'false', 'false', 'false', 'false', 'true', 'true'])
      unmount()
    }
  })

  it('Arabic (Saudi Arabia) also has a Friday–Saturday weekend', async () => {
    await setLanguage('ar')
    const user = userEvent.setup()
    render(<Harness />)
    expect(weekendFlags(await open(user))).toEqual(['false', 'false', 'false', 'false', 'false', 'true', 'true'])
  })

  it('every registered locale defines a valid first day and weekend', () => {
    for (const l of LOCALES) {
      expect([0, 1]).toContain(l.firstDay)
      expect(l.weekend).toHaveLength(2)
      for (const w of l.weekend) expect(w).toBeGreaterThanOrEqual(0)
    }
    expect(LOCALES.find((l) => l.id === 'he')!.weekend).toEqual([5, 6])
  })
})

describe('choosing dates', () => {
  it('returns a date-only YYYY-MM-DD value in every locale and shows it in the locale format', async () => {
    const shown: Record<string, string> = { 'en-US': '12/24/2026', 'en-GB': '24/12/2026', he: '24.12.2026', de: '24.12.2026', fr: '24/12/2026', it: '24/12/2026', es: '24/12/2026' }
    for (const l of LOCALES) {
      await setLanguage(l.id)
      const user = userEvent.setup()
      const { unmount } = render(<Harness />)
      const dialog = await open(user)
      await user.click(day(dialog, '2026-12-24'))
      expect(screen.getByTestId('value')).toHaveTextContent('2026-12-24')
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      const trigger = screen.getByRole('button', { expanded: false })
      expect(trigger).toHaveFocus()
      if (shown[l.id]) expect(trigger.textContent!.replace(/[\u200e\u200f]/g, '')).toContain(shown[l.id])
      unmount()
    }
  })

  it('has Today and Clear buttons and month navigation that never changes the value', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    let dialog = await open(user)
    await user.click(within(dialog).getByRole('button', { name: 'Next month' }))
    expect(within(dialog).getByText(/January 2027/)).toBeInTheDocument()
    expect(screen.getByTestId('value')).toHaveTextContent('2026-12-17')
    await user.click(within(dialog).getByRole('button', { name: 'Today' }))
    expect(screen.getByTestId('value')).toHaveTextContent(todayLocal())
    dialog = await open(user)
    await user.click(within(dialog).getByRole('button', { name: 'Clear date' }))
    expect(screen.getByTestId('value')).toHaveTextContent('')
    expect(screen.getByRole('button', { expanded: false })).toHaveTextContent('Choose a date')
  })
})

describe('keyboard', () => {
  it('moves by day, week and month with the arrow keys, Page keys, Home and End', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await open(user)
    expect(focused()).toBe('2026-12-17')
    await user.keyboard('{ArrowRight}')
    expect(focused()).toBe('2026-12-18')
    await user.keyboard('{ArrowDown}')
    expect(focused()).toBe('2026-12-25')
    await user.keyboard('{PageDown}')
    expect(focused()).toBe('2027-01-25')
    await user.keyboard('{Home}') // 25 Jan 2027 is a Monday; the US week starts on Sunday
    expect(focused()).toBe('2027-01-24')
    await user.keyboard('{End}')
    expect(focused()).toBe('2027-01-30')
    await user.keyboard('{PageUp}{ArrowUp}')
    expect(focused()).toBe('2026-12-23')
  })

  it('mirrors left and right in right-to-left languages', async () => {
    await setLanguage('he')
    const user = userEvent.setup()
    render(<Harness />)
    await open(user)
    await user.keyboard('{ArrowRight}')
    expect(focused()).toBe('2026-12-16') // the right-hand cell is the earlier day
    await user.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(focused()).toBe('2026-12-18')
  })

  it('selects with Enter, closes with Escape and returns focus to the field', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const trigger = screen.getByRole('button', { expanded: false })
    trigger.focus()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('dialog', { name: 'Calendar' })).toBeInTheDocument()
    await user.keyboard('{ArrowRight}{Enter}')
    expect(screen.getByTestId('value')).toHaveTextContent('2026-12-18')
    await user.click(trigger)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
    expect(screen.getByTestId('value')).toHaveTextContent('2026-12-18')
  })

  it('inside a dialog, Escape closes the calendar first and the dialog second', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <Modal open onClose={onClose} title="Edit task">
        <Harness />
      </Modal>,
    )
    await user.click(screen.getByRole('button', { expanded: false }))
    expect(screen.getByRole('dialog', { name: 'Calendar' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog', { name: 'Calendar' })).not.toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
    await user.keyboard('{Escape}')
    expect(onClose).toHaveBeenCalledOnce()
  })
})
