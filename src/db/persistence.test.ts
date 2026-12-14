import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { backupReminderKind, getBackupState, markBackupExported, requestPersistentStorage, setBackupReminders, snoozeBackupReminder } from '@/db/persistence'
import { resetDb } from '@/test/helpers'

beforeEach(resetDb)
afterEach(() => vi.unstubAllGlobals())

const DAY = 86_400_000

describe('persistent storage', () => {
  it('is requested when supported, and quietly ignored when not', async () => {
    expect(await requestPersistentStorage()).toBe(false) // jsdom has no navigator.storage
    const persist = vi.fn().mockResolvedValue(true)
    vi.stubGlobal('navigator', { ...navigator, storage: { persist, persisted: vi.fn().mockResolvedValue(false) } })
    expect(await requestPersistentStorage()).toBe(true)
    expect(persist).toHaveBeenCalledOnce()
    vi.stubGlobal('navigator', { ...navigator, storage: { persist: vi.fn().mockRejectedValue(new Error('denied')) } })
    expect(await requestPersistentStorage()).toBe(false)
  })
})

describe('optional, non-blocking backup reminders', () => {
  const now = Date.now()
  it('only appears when data exists and a backup is missing or older than 30 days', () => {
    expect(backupReminderKind({}, false, now)).toBeNull()
    expect(backupReminderKind({}, true, now)).toBe('never')
    expect(backupReminderKind({ lastExportAt: new Date(now - 10 * DAY).toISOString() }, true, now)).toBeNull()
    expect(backupReminderKind({ lastExportAt: new Date(now - 31 * DAY).toISOString() }, true, now)).toBe('old')
  })
  it('can be snoozed or turned off', async () => {
    expect(backupReminderKind({ snoozedUntil: new Date(now + DAY).toISOString() }, true, now)).toBeNull()
    expect(backupReminderKind({ remindersOff: true }, true, now)).toBeNull()
    await snoozeBackupReminder()
    expect(backupReminderKind(await getBackupState(), true)).toBeNull()
    await setBackupReminders(false)
    expect((await getBackupState()).remindersOff).toBe(true)
    await setBackupReminders(true)
    await markBackupExported()
    const state = await getBackupState()
    expect(state.lastExportAt).toBeTruthy()
    expect(backupReminderKind(state, true)).toBeNull()
  })
})
