import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { Download, FileUp, RotateCcw, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { backupStrategy } from '@/components/projects/backupImport'
import { FormatTools } from '@/components/projects/FormatTools'
import { ImportDialog, type ImportStrategy } from '@/components/projects/ImportDialog'
import { StorageInfo } from '@/components/projects/StorageInfo'
import { Button } from '@/components/ui/Button'
import { Section } from '@/components/ui/Bits'
import { useConfirm, useToast } from '@/components/ui/Feedback'
import { EXTRA_SCHEMAS } from '@/content/formats'
import { db } from '@/db/db'
import { buildBackupFile } from '@/db/bundle'
import { deleteUserPack, importPack, parsePackJson } from '@/db/cheatsheet'
import { demoAvailable, restoreDemo } from '@/db/seed'
import { listSnapshots, deleteSnapshot } from '@/db/snapshots'
import { restoreSnapshot } from '@/db/importer'
import type { PackFile } from '@/domain/schemas'
import { setLanguage, type Lang } from '@/i18n'
import { formatDateTime, todayLocal } from '@/lib/dates'
import { usePrefs, type Motion } from '@/lib/prefs'
import { downloadText, errorMessage } from '@/lib/utils'
import type { Snapshot } from '@/db/db'

export function SnapshotList({ projectId }: { projectId?: string }) {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const snaps = useLiveQuery(() => listSnapshots(projectId), [projectId], [] as Snapshot[])
  return (
    <div className="space-y-2">
      <p className="small muted">{t('snapshots.hint')}</p>
      {!snaps.length && <p className="muted">{t('snapshots.empty')}</p>}
      {snaps.map((s) => (
        <div key={s.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-elevated p-3">
          <div className="min-w-0 flex-1"><p className="truncate font-medium">{s.projectName}</p><p className="small muted">{formatDateTime(s.createdAt, i18n.language)} · {t(`snapshots.reason.${s.reason}`)}</p></div>
          <Button size="sm" onClick={async () => { if (await confirm({ title: t('snapshots.confirmRestore'), message: t('snapshots.restoreHint'), confirmLabel: t('common.restore') })) { try { await restoreSnapshot(s.id); toast(t('snapshots.restored'), { kind: 'success' }) } catch (e) { toast(errorMessage(e), { kind: 'error' }) } } }}><RotateCcw size={14} aria-hidden />{t('common.restore')}</Button>
          <Button size="sm" variant="ghost" onClick={() => deleteSnapshot(s.id)}><Trash2 size={14} aria-hidden />{t('common.delete')}</Button>
        </div>
      ))}
    </div>
  )
}

export default function SettingsPage() {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const { theme, setTheme, motion, setMotion } = usePrefs()
  const [importing, setImporting] = useState(false)
  const [packImport, setPackImport] = useState(false)
  const packs = useLiveQuery(() => db.cheatsheetPacks.toArray(), [], [])
  const counts = useLiveQuery(async () => { const m = new Map<string, number>(); for (const e of await db.cheatsheetEntries.toArray()) if (!e.projectId) m.set(e.packId, (m.get(e.packId) ?? 0) + 1); return m }, [], new Map<string, number>())

  const packStrategy: ImportStrategy<PackFile> = {
    title: t('settings.importPack'), accept: '.json,application/json', modes: ['merge'],
    hint: <p className="muted">{t('settings.packHint')}</p>,
    parse: (_n, text) => parsePackJson(text),
    preview: async (p) => ({ lines: [t('import.previewPack', { name: p.name, count: p.entries.length })] }),
    apply: async (p) => importPack(p),
  }

  return (
    <div className="mx-auto max-w-4xl space-y-4 p-6">
      <Section title={t('settings.appearance')}>
        <div className="grid grid-cols-3 gap-4">
          <label className="block"><span className="label">{t('settings.language')}</span>
            <select className="input" value={i18n.language} onChange={(e) => setLanguage(e.target.value as Lang)}><option value="en">English</option><option value="he">עברית</option></select></label>
          <label className="block"><span className="label">{t('settings.theme')}</span>
            <select className="input" value={theme} onChange={(e) => setTheme(e.target.value as 'dark' | 'light')}><option value="dark">{t('settings.dark')}</option><option value="light">{t('settings.light')}</option></select></label>
          <label className="block"><span className="label">{t('settings.motion')}</span>
            <select className="input" value={motion} onChange={(e) => setMotion(e.target.value as Motion)}><option value="system">{t('settings.motion.system')}</option><option value="reduce">{t('settings.motion.reduce')}</option><option value="full">{t('settings.motion.full')}</option></select></label>
        </div>
        <p className="small muted mt-2">{t('settings.accessibilityHint')}</p>
      </Section>

      <Section title={t('settings.data')}>
        <div className="flex flex-wrap gap-2">
          <Button onClick={async () => downloadText(`code-atlas-backup-${todayLocal()}.json`, JSON.stringify(await buildBackupFile('backup'), null, 2))}><Download size={16} aria-hidden />{t('settings.exportAll')}</Button>
          <Button onClick={() => setImporting(true)}><FileUp size={16} aria-hidden />{t('settings.importData')}</Button>
          <Link to="/trash" className="btn"><Trash2 size={16} aria-hidden />{t('nav.trash')}</Link>
          {demoAvailable() && <Button onClick={async () => { try { await restoreDemo(` (${t('import.copySuffix')})`); toast(t('settings.demoRestored'), { kind: 'success' }) } catch (e) { toast(errorMessage(e), { kind: 'error' }) } }}><RotateCcw size={16} aria-hidden />{t('settings.restoreDemo')}</Button>}
        </div>
        <h3 className="mb-1 mt-4">{t('settings.storage')}</h3>
        <StorageInfo />
      </Section>

      <Section title={t('settings.formats')}>
        <p className="muted mb-3">{t('settings.formatsHint')}</p>
        <h3 className="mb-1">{t('nav.roadmap')}</h3><FormatTools kind="roadmap" />
        <h3 className="mb-1 mt-4">{t('nav.learning')}</h3><FormatTools kind="learning" />
        <h3 className="mb-1 mt-4">{t('settings.otherSchemas')}</h3>
        <div className="flex flex-wrap gap-2">{Object.values(EXTRA_SCHEMAS).map((f) => <Button key={f.name} size="sm" onClick={() => downloadText(f.name, f.text, f.mime)}><Download size={14} aria-hidden />{f.name}</Button>)}</div>
      </Section>

      <Section title={t('settings.cheatSheets')} action={<Button size="sm" onClick={() => setPackImport(true)}><FileUp size={14} aria-hidden />{t('settings.importPack')}</Button>}>
        <ul className="space-y-1.5">
          {packs.filter((p) => !p.id.startsWith('custom-')).map((p) => (
            <li key={p.id} className="flex items-center gap-2 rounded-xl bg-elevated px-3 py-2">
              <span className="font-medium">{p.name}</span><span className="chip">{p.premade ? t('settings.premade') : t('settings.imported')}</span>
              <span className="small muted">{t('settings.entries', { count: counts.get(p.id) ?? 0 })}</span>
              {!p.premade && <Button size="sm" variant="ghost" className="ms-auto" onClick={async () => { if (await confirm({ title: t('settings.removePack', { name: p.name }), danger: true, confirmLabel: t('common.remove') })) await deleteUserPack(p.id) }}>{t('common.remove')}</Button>}
            </li>
          ))}
        </ul>
      </Section>

      <Section title={t('settings.snapshots')}><SnapshotList /></Section>
      <ImportDialog open={importing} onClose={() => setImporting(false)} strategy={backupStrategy(t, t('settings.importData'))} />
      <ImportDialog open={packImport} onClose={() => setPackImport(false)} strategy={packStrategy} />
    </div>
  )
}
