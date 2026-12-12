import type { TFunction } from 'i18next'
import type { ImportStrategy } from './ImportDialog'
import { applyBackup, parseBackup, previewBackup } from '@/db/importer'
import type { BackupFile } from '@/domain/schemas'

/** Import strategy for full backups and single-project files: validate, preview, then Create copy / Merge / Replace. */
export function backupStrategy(t: TFunction, title: string): ImportStrategy<BackupFile> {
  return {
    title,
    accept: '.json,application/json',
    modes: ['copy', 'merge', 'replace'],
    hint: <p className="muted">{t('backup.importHint')}</p>,
    parse: (_name, text) => parseBackup(text),
    preview: async (file, mode) => {
      const p = await previewBackup(file)
      const lines = p.projects.map((x) => t('import.previewProject', { name: x.name, state: x.exists ? t('import.exists') : t('import.new'), tasks: x.counts.tasks, notes: x.counts.notes }))
      if (p.packs) lines.push(t('import.previewPacks', { count: p.packs }))
      if (mode === 'replace' && p.projects.some((x) => x.exists)) lines.push(t('import.snapshotNote'))
      return { lines, blockers: mode === 'copy' ? [] : p.projects.flatMap((x) => x.conflicts) }
    },
    apply: async (file, mode) => { await applyBackup(file, mode, { copySuffix: ` (${t('import.copySuffix')})` }) },
  }
}
