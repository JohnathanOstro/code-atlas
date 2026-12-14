import { getMeta, setMeta } from './db'
import { nowIso } from '@/lib/utils'

/**
 * Ask the browser to keep our data when disk space is low. This is a request, not a guarantee, and it is
 * never a replacement for a backup. Failure or lack of support is silently ignored.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false
    if (await navigator.storage.persisted?.()) return true
    return await navigator.storage.persist()
  } catch {
    return false
  }
}

export const isStoragePersistent = async (): Promise<boolean | undefined> => {
  try {
    return navigator.storage?.persisted ? await navigator.storage.persisted() : undefined
  } catch {
    return undefined
  }
}

const DAY = 86_400_000
export const BACKUP_INTERVAL_DAYS = 30
const SNOOZE_DAYS = 14

export interface BackupState {
  lastExportAt?: string
  snoozedUntil?: string
  remindersOff?: boolean
}

export const getBackupState = async (): Promise<BackupState> => (await getMeta<BackupState>('backupState')) ?? {}
const saveBackupState = (s: BackupState) => setMeta('backupState', s)

export async function markBackupExported(): Promise<void> {
  await saveBackupState({ ...(await getBackupState()), lastExportAt: nowIso(), snoozedUntil: undefined })
}
export async function snoozeBackupReminder(): Promise<void> {
  await saveBackupState({ ...(await getBackupState()), snoozedUntil: new Date(Date.now() + SNOOZE_DAYS * DAY).toISOString() })
}
export async function setBackupReminders(enabled: boolean): Promise<void> {
  await saveBackupState({ ...(await getBackupState()), remindersOff: !enabled })
}

/** A reminder is optional and non-blocking: only when data exists, reminders are on, it is not snoozed, and the last backup is old. */
export function backupReminderKind(state: BackupState, hasData: boolean, now = Date.now()): 'never' | 'old' | null {
  if (!hasData || state.remindersOff) return null
  if (state.snoozedUntil && new Date(state.snoozedUntil).getTime() > now) return null
  if (!state.lastExportAt) return 'never'
  return now - new Date(state.lastExportAt).getTime() > BACKUP_INTERVAL_DAYS * DAY ? 'old' : null
}
