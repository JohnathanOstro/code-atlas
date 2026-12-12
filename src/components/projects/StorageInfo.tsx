import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { exportProjectBundle } from '@/db/bundle'
import { byteSize, formatBytes } from '@/lib/utils'

/** Estimated local storage usage, plus the reminder that clearing site data can erase everything. */
export function StorageInfo({ projectId }: { projectId?: string }) {
  const { t } = useTranslation()
  const [est, setEst] = useState<{ usage?: number; quota?: number } | null>(null)
  const [projectBytes, setProjectBytes] = useState<number | null>(null)
  useEffect(() => {
    navigator.storage?.estimate?.().then(setEst).catch(() => setEst({}))
    if (projectId) exportProjectBundle(projectId).then((b) => setProjectBytes(byteSize(b))).catch(() => setProjectBytes(null))
  }, [projectId])
  return (
    <div className="space-y-2">
      {projectId && <p>{t('storage.project')}: <strong>{projectBytes === null ? '…' : formatBytes(projectBytes)}</strong></p>}
      <p>{t('storage.total')}: <strong>{est?.usage !== undefined ? formatBytes(est.usage) : t('storage.unknown')}</strong>{est?.quota ? ` / ${formatBytes(est.quota)}` : ''}</p>
      <p className="small muted">{t('storage.warning')}</p>
    </div>
  )
}
