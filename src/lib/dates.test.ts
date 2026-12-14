import { describe, expect, it } from 'vitest'
import { addDays, formatDate, formatDateTime, formatLocalDate, isDateOnly, relativeTime, todayLocal } from '@/lib/dates'
import { isOverdue } from '@/domain/helpers'
import type { Task } from '@/domain/schemas'

const clean = (s: string) => s.replace(/[\u200e\u200f\u061c]/g, '')

describe('date-only values', () => {
  it('validates real calendar dates only', () => {
    expect(isDateOnly('2026-02-28')).toBe(true)
    expect(isDateOnly('2026-02-30')).toBe(false)
    expect(isDateOnly('2026-02-28T10:00:00Z')).toBe(false)
    expect(isDateOnly('28/02/2026')).toBe(false)
  })
  it('uses the local calendar date for "today" and adds days safely', () => {
    expect(todayLocal(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(todayLocal(new Date(2026, 0, 5, 0, 1))).toBe('2026-01-05')
    expect(addDays('2026-01-31', 1)).toBe('2026-02-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })
  it('flags only open tasks as overdue', () => {
    const base = { dueDate: '2026-01-01', status: 'todo' } as Task
    expect(isOverdue(base, '2026-01-02')).toBe(true)
    expect(isOverdue({ ...base, status: 'completed' }, '2026-01-02')).toBe(false)
    expect(isOverdue(base, '2026-01-01')).toBe(false)
  })
})

describe('locale-aware date display (storage stays YYYY-MM-DD)', () => {
  const cases: Array<[string, string]> = [
    ['en-US', '03/05/2026'], // month/day/year
    ['en-GB', '05/03/2026'],
    ['he-IL', '05.03.2026'],
    ['de-DE', '05.03.2026'],
    ['fr-FR', '05/03/2026'],
    ['it-IT', '05/03/2026'],
    ['es-ES', '05/03/2026'],
  ]
  it.each(cases)('formats 2026-03-05 for %s', (locale, expected) => {
    expect(clean(formatDate('2026-03-05', locale))).toBe(expected)
  })

  it('formats Arabic (ar-SA) as a Gregorian date with Latin digits, not Hijri', () => {
    const out = clean(formatDate('2026-03-05', 'ar-SA'))
    expect(out).toBe('05/03/2026')
    expect(out).not.toMatch(/14\d\d/)
  })

  it('accepts app locale ids as well as plain region tags', () => {
    expect(formatDate('2026-03-05', 'en-US')).toBe(formatDate('2026-03-05', 'en'))
    expect(clean(formatDate('2026-03-05', 'he'))).toBe(clean(formatDate('2026-03-05', 'he-IL')))
    expect(clean(formatDate('2026-03-05', 'ar'))).toBe(clean(formatDate('2026-03-05', 'ar-SA')))
  })

  it('never shifts a date-only value, whatever the time zone', () => {
    for (const day of ['2026-01-01', '2026-12-31', '2026-03-29', '2026-10-25']) {
      const [y, m, d] = day.split('-')
      expect(formatDate(day, 'en-GB')).toBe(`${d}/${m}/${y}`)
    }
    expect(formatDate(null)).toBe('')
    expect(formatDate('garbage', 'de-DE')).toBe('')
  })

  it('formats activity timestamps in the selected locale and an explicit or local time zone', () => {
    const iso = '2026-03-05T23:30:00.000Z'
    expect(formatDateTime(iso, 'en-GB', 'Asia/Tokyo')).toBe('06/03/2026, 08:30')
    expect(formatDateTime(iso, 'en-US', 'America/New_York')).toBe('03/05/2026, 06:30 PM')
    expect(clean(formatDateTime(iso, 'de-DE', 'Europe/Berlin'))).toBe('06.03.2026, 00:30')
    expect(clean(formatDateTime(iso, 'he-IL', 'Asia/Jerusalem'))).toBe('06.03.2026, 01:30')
    expect(clean(formatDateTime(iso, 'ar-SA', 'Asia/Riyadh'))).toMatch(/^06\/03\/2026/)
    expect(formatDateTime(iso, 'fr-FR', 'UTC')).toContain('05/03/2026')
    expect(formatDateTime(iso, 'it-IT', 'UTC')).toContain('05/03/2026')
    expect(formatDateTime(iso, 'es-ES', 'UTC')).toContain('05/03/2026')
    expect(formatDateTime('not a date', 'en-US')).toBe('')
  })

  it('formats the local date of a UTC timestamp and relative times without throwing', () => {
    expect(formatLocalDate(new Date(2026, 2, 5, 12).toISOString(), 'en-GB')).toBe('05/03/2026')
    for (const l of ['en-US', 'en-GB', 'he', 'ar', 'de', 'fr', 'it', 'es']) {
      expect(relativeTime(new Date(Date.now() - 3 * 3_600_000).toISOString(), l).length).toBeGreaterThan(0)
    }
  })
})
