import { useLiveQuery } from 'dexie-react-hooks'
import { DatabaseBackup } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Feedback'
import { getMeta, db } from '@/db/db'
import { buildBackupFile } from '@/db/bundle'
import { backupReminderKind, markBackupExported, setBackupReminders, snoozeBackupReminder, type BackupState } from '@/db/persistence'
import { todayLocal } from '@/lib/dates'
import { downloadText, errorMessage } from '@/lib/utils'

/** Export a full backup and remember when it happened. */
export async function exportAllData(): Promise<void> {
  downloadText(`code-atlas-backup-${todayLocal()}.json`, JSON.stringify(await buildBackupFile('backup'), null, 2))
  await markBackupExported()
}

/** An optional, dismissible reminder on the Dashboard. It never blocks anything. */
export function BackupReminder() {
  const { t } = useTranslation()
  const toast = useToast()
  const kind = useLiveQuery(async () => {
    const state = (await getMeta<BackupState>('backupState')) ?? {}
    return backupReminderKind(state, (await db.projects.count()) > 0)
  }, [], null)
  if (!kind) return null
  return (
    <div role="region" aria-label={t('storage.persistent')} className="panel flex flex-wrap items-center gap-3" style={{ borderColor: 'var(--primary)' }}>
      <DatabaseBackup size={20} aria-hidden className="shrink-0" style={{ color: 'var(--primary)' }} />
      <p className="min-w-0 flex-1">{t(`backup.reminder.${kind}`)}</p>
      <Button variant="primary" size="sm" onClick={() => exportAllData().catch((e) => toast(errorMessage(e), { kind: 'error' }))}>{t('backup.reminder.export')}</Button>
      <Button size="sm" onClick={() => snoozeBackupReminder()}>{t('backup.reminder.later')}</Button>
      <Button size="sm" variant="ghost" onClick={() => setBackupReminders(false)}>{t('backup.reminder.off')}</Button>
    </div>
  )
}
