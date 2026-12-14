import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLiveQuery } from 'dexie-react-hooks'
import { getMeta } from '@/db/db'
import { getBackupState, isStoragePersistent, setBackupReminders, type BackupState } from '@/db/persistence'
import { formatDateTime } from '@/lib/dates'
import { exportProjectBundle } from '@/db/bundle'
import { byteSize, formatBytes } from '@/lib/utils'

/** Estimated local storage usage, plus the reminder that clearing site data can erase everything. */
export function StorageInfo({ projectId }: { projectId?: string }) {
  const { t, i18n } = useTranslation()
  const [persistent, setPersistent] = useState<boolean | undefined>(undefined)
  const backup = useLiveQuery(async () => (await getMeta<BackupState>('backupState')) ?? (await getBackupState()), [], {} as BackupState)
  const [est, setEst] = useState<{ usage?: number; quota?: number } | null>(null)
  const [projectBytes, setProjectBytes] = useState<number | null>(null)
  useEffect(() => {
    isStoragePersistent().then(setPersistent)
    navigator.storage?.estimate?.().then(setEst).catch(() => setEst({}))
    if (projectId) exportProjectBundle(projectId).then((b) => setProjectBytes(byteSize(b))).catch(() => setProjectBytes(null))
  }, [projectId])
  return (
    <div className="space-y-2">
      {projectId && <p>{t('storage.project')}: <strong>{projectBytes === null ? '…' : formatBytes(projectBytes)}</strong></p>}
      <p>{t('storage.total')}: <strong>{est?.usage !== undefined ? formatBytes(est.usage) : t('storage.unknown')}</strong>{est?.quota ? ` / ${formatBytes(est.quota)}` : ''}</p>
      {!projectId && (
        <>
          <p>{t('storage.persistent')}: <strong>{persistent === undefined ? t('storage.persistent.unsupported') : persistent ? t('storage.persistent.yes') : t('storage.persistent.no')}</strong></p>
          <p>{t('storage.lastBackup')}: <strong>{backup.lastExportAt ? formatDateTime(backup.lastExportAt, i18n.language) : t('storage.never')}</strong></p>
          <label className="check"><input type="checkbox" checked={!backup.remindersOff} onChange={(e) => setBackupReminders(e.target.checked)} />{t('settings.backupReminders')}</label>
        </>
      )}
      <p className="small muted">{t('storage.warning')}</p>
    </div>
  )
}
