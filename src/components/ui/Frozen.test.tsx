import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { BlockedChip } from '@/components/ui/Bits'
import { LOCALES, en, setLanguage, translations } from '@/i18n'
import { taskSchema } from '@/domain/schemas'

beforeEach(async () => {
  await setLanguage('en-US')
})

describe('"Blocked" is shown as "Frozen"', () => {
  it('the chip says Frozen and uses a snowflake instead of a lock', () => {
    const { container } = render(<BlockedChip reason="Waiting for an API key" />)
    expect(screen.getByText('Frozen')).toBeInTheDocument()
    expect(screen.queryByText('Blocked')).not.toBeInTheDocument()
    expect(container.querySelector('.lucide-snowflake')).toBeInTheDocument()
    expect(container.querySelector('.lucide-lock')).not.toBeInTheDocument()
    expect(container.querySelector('.chip-blocked')).toHaveAttribute('title', 'Waiting for an API key')
  })

  it('no English interface text calls a task "blocked" any more', () => {
    const offenders = Object.entries(en).filter(([k, v]) => /block/i.test(v.replace(/\{\{\w+\}\}/g, '')) && k !== 'startup.failedBody') // placeholders such as {{blocked}} are code, not text
    expect(offenders).toEqual([])
    expect(en['task.blocked']).toBe('Frozen')
    expect(en['tasks.quick.blocked']).toBe('Frozen')
    expect(en['activity.task.blocked']).toBe('was frozen')
    expect(en['activity.task.unblocked']).toBe('was unfrozen')
  })

  it('every locale uses its own word for frozen', () => {
    const expected: Record<string, string> = { he: 'מוקפאת', ar: 'مجمّدة', de: 'Eingefroren', fr: 'Gelée', it: 'Congelata', es: 'Congelada', 'en-US': 'Frozen', 'en-GB': 'Frozen', ru: 'Заморожена' }
    for (const l of LOCALES) expect(translations[l.id]['task.blocked'], l.id).toBe(expected[l.id])
  })

  it('stored data keeps its field names, so older backups and files still import', () => {
    expect(Object.keys(taskSchema.shape)).toEqual(expect.arrayContaining(['blocked', 'blockedReason']))
  })
})
