import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Field } from '@/components/ui/Bits'
import { useToast } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { db } from '@/db/db'
import { saveCustomEntry } from '@/db/cheatsheet'
import type { CheatEntry } from '@/domain/schemas'
import { errorMessage, isHttpUrl, splitList, uniq } from '@/lib/utils'

/** Project-specific entries. Shared premade entries are never edited directly; the user edits a copy. */
export function CustomEntryDialog({ projectId, value, onClose }: { projectId: string; value: CheatEntry | 'new' | null; onClose: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const packs = useLiveQuery(() => db.cheatsheetPacks.toArray(), [], [])
  const entries = useLiveQuery(() => db.cheatsheetEntries.where('projectId').equals(projectId).toArray(), [projectId], [])
  const blank = { name: '', syntax: '', short: '', description: '', category: '', tags: '', docsUrl: '', dangerous: false, danger: '', tab: 'pl' as 'pl' | 'cli' }
  const [f, setF] = useState(blank)
  const [errors, setErrors] = useState<Record<string, string>>({})
  useEffect(() => {
    if (!value) return
    setErrors({})
    if (value === 'new') return setF(blank)
    const tab = packs.find((p) => p.id === value.packId)?.tab ?? 'pl'
    setF({ name: value.name, syntax: value.syntax, short: value.short, description: value.description, category: value.category, tags: value.tags.join(', '), docsUrl: value.docsUrl ?? '', dangerous: !!value.dangerous, danger: value.danger ?? '', tab })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value])
  const categories = uniq(entries.map((e) => e.category))

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    const next: Record<string, string> = {}
    if (!f.name.trim()) next.name = t('common.required')
    if (!f.syntax.trim()) next.syntax = t('common.required')
    if (f.docsUrl.trim() && !isHttpUrl(f.docsUrl.trim())) next.docsUrl = t('project.badUrl')
    if (f.dangerous && !f.danger.trim()) next.danger = t('cheat.dangerExplain')
    setErrors(next)
    if (Object.keys(next).length) return
    try {
      await saveCustomEntry(projectId, { ...f, tags: splitList(f.tags), docsUrl: f.docsUrl.trim(), packId: value && value !== 'new' ? value.packId : undefined }, value && value !== 'new' ? value.id : undefined)
      onClose()
    } catch (er) {
      toast(errorMessage(er), { kind: 'error' })
    }
  }
  return (
    <Modal open={!!value} onClose={onClose} wide title={value === 'new' ? t('cheat.addEntry') : t('cheat.editEntry')}
      footer={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button variant="primary" type="submit" form="entry-form">{t('common.save')}</Button></>}>
      <form id="entry-form" onSubmit={submit} className="grid grid-cols-2 gap-3 pt-2">
        <Field label={t('common.name')} error={errors.name}><input className="input" value={f.name} aria-invalid={!!errors.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <Field label={t('cheat.category')} hint={t('cheat.categoryHint')}><input className="input" list="cat-list" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} /><datalist id="cat-list">{categories.map((c) => <option key={c} value={c} />)}</datalist></Field>
        <Field label={t('cheat.syntax')} error={errors.syntax} className="col-span-2"><textarea className="input code" dir="ltr" value={f.syntax} aria-invalid={!!errors.syntax} onChange={(e) => setF({ ...f, syntax: e.target.value })} /></Field>
        <Field label={t('cheat.short')} className="col-span-2"><input className="input" value={f.short} onChange={(e) => setF({ ...f, short: e.target.value })} /></Field>
        <Field label={t('common.description')} className="col-span-2"><textarea className="input" value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <Field label={t('cheat.tab')}><select className="input" value={f.tab} disabled={value !== 'new'} onChange={(e) => setF({ ...f, tab: e.target.value as 'pl' | 'cli' })}><option value="pl">{t('cheat.tab.pl')}</option><option value="cli">{t('cheat.tab.cli')}</option></select></Field>
        <Field label={t('common.tags')} hint={t('common.commaSeparated')}><input className="input" value={f.tags} onChange={(e) => setF({ ...f, tags: e.target.value })} /></Field>
        <Field label={t('cheat.docs')} error={errors.docsUrl} className="col-span-2"><input className="input code" dir="ltr" value={f.docsUrl} aria-invalid={!!errors.docsUrl} onChange={(e) => setF({ ...f, docsUrl: e.target.value })} /></Field>
        <label className="check col-span-2"><input type="checkbox" checked={f.dangerous} onChange={(e) => setF({ ...f, dangerous: e.target.checked })} />{t('cheat.markDangerous')}</label>
        {f.dangerous && <Field label={t('cheat.dangerEffect')} error={errors.danger} className="col-span-2"><input className="input" value={f.danger} aria-invalid={!!errors.danger} onChange={(e) => setF({ ...f, danger: e.target.value })} /></Field>}
      </form>
    </Modal>
  )
}
