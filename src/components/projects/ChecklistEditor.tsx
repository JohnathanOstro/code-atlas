import { useState } from 'react'
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, IconButton } from '@/components/ui/Button'
import type { ChecklistItem } from '@/domain/schemas'
import { arrayMove, uid } from '@/lib/utils'

/** Add, edit, reorder, remove and tick checklist items. Text edits are committed when a field loses focus. */
export function ChecklistEditor({ items, onChange }: { items: ChecklistItem[]; onChange: (items: ChecklistItem[]) => void }) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState('')
  const add = () => {
    if (!draft.trim()) return
    onChange([...items, { id: uid(), text: draft.trim(), done: false }])
    setDraft('')
  }
  return (
    <div className="space-y-2">
      <ul className="space-y-1.5">
        {items.map((it, i) => (
          <li key={it.id} className="flex items-center gap-2">
            <input type="checkbox" className="h-4 w-4 shrink-0" style={{ accentColor: 'var(--primary)' }} aria-label={t('checklist.done')} checked={it.done} onChange={(e) => onChange(items.map((x) => (x.id === it.id ? { ...x, done: e.target.checked } : x)))} />
            <input className="input h-8" aria-label={t('checklist.item')} defaultValue={it.text} onBlur={(e) => e.target.value.trim() && e.target.value !== it.text && onChange(items.map((x) => (x.id === it.id ? { ...x, text: e.target.value.trim() } : x)))} />
            <IconButton size="sm" label={t('roadmap.moveUp')} disabled={i === 0} onClick={() => onChange(arrayMove(items, i, i - 1))}><ArrowUp size={16} aria-hidden /></IconButton>
            <IconButton size="sm" label={t('roadmap.moveDown')} disabled={i === items.length - 1} onClick={() => onChange(arrayMove(items, i, i + 1))}><ArrowDown size={16} aria-hidden /></IconButton>
            <IconButton size="sm" label={t('common.remove')} onClick={() => onChange(items.filter((x) => x.id !== it.id))}><X size={16} aria-hidden /></IconButton>
          </li>
        ))}
        {!items.length && <li className="small muted">{t('checklist.empty')}</li>}
      </ul>
      <div className="flex gap-2">
        <input className="input h-8" aria-label={t('checklist.new')} placeholder={t('checklist.new')} value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add() } }} />
        <Button size="sm" onClick={add}><Plus size={16} aria-hidden />{t('common.add')}</Button>
      </div>
    </div>
  )
}
