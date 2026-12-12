import { describe, expect, it } from 'vitest'
import { addDays, formatDateOnly, isDateOnly, todayLocal } from '@/lib/dates'
import { isOverdue } from '@/domain/helpers'
import type { Task } from '@/domain/schemas'

describe('date-only values', () => {
  it('validates real calendar dates only', () => {
    expect(isDateOnly('2026-02-28')).toBe(true)
    expect(isDateOnly('2026-02-30')).toBe(false)
    expect(isDateOnly('2026-02-28T10:00:00Z')).toBe(false)
    expect(isDateOnly('28/02/2026')).toBe(false)
  })
  it('displays as DD/MM/YY without timezone shifts', () => {
    expect(formatDateOnly('2026-03-05')).toBe('05/03/26')
    expect(formatDateOnly(null)).toBe('')
    expect(formatDateOnly('garbage')).toBe('')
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
