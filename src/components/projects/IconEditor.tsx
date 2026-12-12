import { useState } from 'react'
import { Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { Tabs } from '@/components/ui/Bits'
import type { ProjectIcon as Icon } from '@/domain/schemas'
import { cx } from '@/lib/utils'
import { BUILTIN_ICONS, ICON_COLORS, ProjectIcon } from './ProjectIcon'

const MAX_BYTES = 1024 * 1024
type Mode = 'upload' | 'initials' | 'builtin' | 'default'

/** Icon preview with a pencil affordance. Offers upload, initials, built-in icons and the generated default. */
export function IconEditor({ name, value, onChange }: { name: string; value: Icon; onChange: (i: Icon) => void }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [mode, setMode] = useState<Mode>(value.kind === 'initials' ? 'initials' : value.kind === 'builtin' ? 'builtin' : value.kind === 'image' ? 'upload' : 'default')
  const [error, setError] = useState('')
  const [text, setText] = useState(value.kind === 'initials' ? value.text : name.trim().slice(0, 2).toUpperCase())
  const [color, setColor] = useState(value.kind === 'initials' ? value.bg : value.kind === 'builtin' ? value.color : ICON_COLORS[0])

  const Swatches = ({ onPick }: { onPick: (c: string) => void }) => (
    <div className="flex flex-wrap gap-2" role="group" aria-label={t('icon.color')}>
      {ICON_COLORS.map((c) => (
        <button key={c} type="button" aria-label={c} aria-pressed={color === c} onClick={() => { setColor(c); onPick(c) }} className="h-7 w-7 rounded-full border-2" style={{ background: c, borderColor: color === c ? 'var(--text)' : 'transparent' }} />
      ))}
    </div>
  )

  return (
    <div className="space-y-3">
      <button type="button" className="relative inline-block rounded-xl" aria-expanded={open} aria-label={t('icon.edit')} title={t('icon.edit')} onClick={() => setOpen((o) => !o)}>
        <ProjectIcon project={{ name, icon: value }} size={64} />
        <span aria-hidden className="absolute -bottom-1.5 -end-1.5 rounded-full border p-1" style={{ background: 'var(--surface)' }}><Pencil size={12} /></span>
      </button>
      {open && (
        <div className="panel space-y-3">
          <Tabs label={t('icon.edit')} value={mode} onChange={setMode} items={[{ id: 'upload', label: t('icon.upload') }, { id: 'initials', label: t('icon.initials') }, { id: 'builtin', label: t('icon.builtin') }, { id: 'default', label: t('icon.default') }]} />
          {mode === 'upload' && (
            <div className="space-y-2">
              <label className="btn cursor-pointer">{t('icon.chooseImage')}
                <input type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml" className="sr-only" onChange={(e) => {
                  const f = e.target.files?.[0]
                  e.target.value = ''
                  if (!f) return
                  if (f.size > MAX_BYTES) return setError(t('icon.tooLarge'))
                  setError('')
                  const r = new FileReader()
                  r.onload = () => onChange({ kind: 'image', dataUrl: String(r.result) })
                  r.readAsDataURL(f)
                }} />
              </label>
              <p className="small muted">{t('icon.limit')}</p>
              {error && <p role="alert" className="field-error">{error}</p>}
            </div>
          )}
          {mode === 'initials' && (
            <div className="space-y-2">
              <label className="block max-w-32"><span className="label">{t('icon.initialsLabel')}</span>
                <input className="input" maxLength={2} value={text} onChange={(e) => { setText(e.target.value); onChange({ kind: 'initials', text: e.target.value.toUpperCase(), bg: color }) }} /></label>
              <Swatches onPick={(c) => onChange({ kind: 'initials', text: text.toUpperCase(), bg: c })} />
            </div>
          )}
          {mode === 'builtin' && (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1" role="group" aria-label={t('icon.builtin')}>
                {Object.entries(BUILTIN_ICONS).map(([key, I]) => (
                  <button key={key} type="button" aria-label={key} aria-pressed={value.kind === 'builtin' && value.name === key} className={cx('btn btn-icon', value.kind === 'builtin' && value.name === key && 'chip-info')} onClick={() => onChange({ kind: 'builtin', name: key, color })}><I size={18} aria-hidden /></button>
                ))}
              </div>
              <Swatches onPick={(c) => onChange({ kind: 'builtin', name: value.kind === 'builtin' ? value.name : 'terminal', color: c })} />
            </div>
          )}
          {mode === 'default' && <Button onClick={() => onChange({ kind: 'default' })}>{t('icon.useDefault')}</Button>}
        </div>
      )}
    </div>
  )
}
