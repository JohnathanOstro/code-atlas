import { ArchiveRestore, Trash2 } from 'lucide-react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { EmptyState } from '@/components/ui/Bits'
import { Button } from '@/components/ui/Button'
import { useConfirm, useToast } from '@/components/ui/Feedback'
import { db, type TrashItem } from '@/db/db'
import { purgeFromTrash, restoreFromTrash } from '@/db/trash'
import { formatDateTime } from '@/lib/dates'
import { errorMessage } from '@/lib/utils'

export default function TrashPage() {
  const { t, i18n } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const items = useLiveQuery(async () => (await db.trash.toArray()).sort((a, b) => b.deletedAt.localeCompare(a.deletedAt)), [], [] as TrashItem[])
  const names = useLiveQuery(async () => new Map((await db.projects.toArray()).map((p) => [p.id, p.name])), [], new Map<string, string>())

  async function restore(i: TrashItem) {
    try { await restoreFromTrash(i.id); toast(t('trash.restored'), { kind: 'success' }) } catch (e) { toast(errorMessage(e), { kind: 'error' }) }
  }
  async function purge(i: TrashItem) {
    const ok = await confirm({ title: t('trash.confirmTitle', { title: i.title }), message: i.kind === 'project' ? t('trash.confirmProject') : t('trash.confirmItem'), danger: true, confirmLabel: t('trash.deleteForever') })
    if (ok) { await purgeFromTrash(i.id); toast(t('trash.deleted')) }
  }
  return (
    <div className="space-y-3 p-6">
      <p className="muted">{t('trash.hint')}</p>
      {!items.length && <div className="panel"><EmptyState icon={Trash2} title={t('trash.empty')} /></div>}
      {items.map((i) => (
        <div key={i.id} className="card flex items-center gap-3">
          <span className="chip">{t(`trash.kind.${i.kind}`)}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-medium">{i.title}</p>
            <p className="small muted">{i.kind !== 'project' && names.get(i.projectId) ? `${names.get(i.projectId)} · ` : ''}{formatDateTime(i.deletedAt, i18n.language)}</p>
          </div>
          <Button onClick={() => restore(i)}><ArchiveRestore size={16} aria-hidden />{t('common.restore')}</Button>
          <Button variant="ghost" onClick={() => purge(i)}><Trash2 size={16} aria-hidden />{t('trash.deleteForever')}</Button>
        </div>
      ))}
    </div>
  )
}
