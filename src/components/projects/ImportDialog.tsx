import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/Button'
import { useConfirm, useToast } from '@/components/ui/Feedback'
import { Modal } from '@/components/ui/Modal'
import { Warning } from '@/components/ui/Bits'
import type { ImportMode } from '@/db/importer'
import { errorMessage } from '@/lib/utils'
import type { Result } from '@/lib/validation'

export interface PreviewInfo {
  lines: string[]
  warnings?: string[]
  blockers?: string[]
}

export interface ImportStrategy<P> {
  title: string
  accept: string
  hint?: ReactNode
  modes: ImportMode[]
  parse: (filename: string, text: string) => Result<P>
  preview: (parsed: P, mode: ImportMode) => Promise<PreviewInfo>
  apply: (parsed: P, mode: ImportMode) => Promise<void>
}

/**
 * One flow for every import: choose or paste a file, validate it, preview the effect, pick a mode, apply.
 * Validation errors and failed writes never change existing data.
 */
export function ImportDialog<P>({ open, onClose, strategy, onDone }: { open: boolean; onClose: () => void; strategy: ImportStrategy<P>; onDone?: () => void }) {
  const { t } = useTranslation()
  const toast = useToast()
  const confirm = useConfirm()
  const sRef = useRef(strategy)
  sRef.current = strategy
  const [name, setName] = useState('import.json')
  const [text, setText] = useState('')
  const [parsed, setParsed] = useState<Result<P> | null>(null)
  const [mode, setMode] = useState<ImportMode>(strategy.modes[0])
  const [info, setInfo] = useState<PreviewInfo | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (open) {
      setText('')
      setParsed(null)
      setInfo(null)
      setMode(sRef.current.modes[0])
    }
  }, [open])

  useEffect(() => {
    if (!parsed?.ok) return setInfo(null)
    let live = true
    sRef.current.preview(parsed.value, mode).then((i) => live && setInfo(i)).catch((e) => live && setInfo({ lines: [], blockers: [errorMessage(e)] }))
    return () => {
      live = false
    }
  }, [parsed, mode])

  const check = (n: string, tx: string) => setParsed(tx.trim() ? sRef.current.parse(n, tx) : null)

  async function apply() {
    if (!parsed?.ok) return
    if (mode === 'replace') {
      const ok = await confirm({ title: t('import.confirmReplace'), message: t('import.replaceMessage'), confirmLabel: t('import.replace'), danger: true })
      if (!ok) return
    }
    setBusy(true)
    try {
      await strategy.apply(parsed.value, mode)
      toast(t('import.done'), { kind: 'success' })
      onDone?.()
      onClose()
    } catch (e) {
      toast(`${t('import.failed')} ${errorMessage(e)}`, { kind: 'error' })
    } finally {
      setBusy(false)
    }
  }

  const blocked = !!info?.blockers?.length
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={strategy.title}
      wide
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant="primary" disabled={!parsed?.ok || !info || blocked || busy} onClick={apply}>
            {t('import.apply')}
          </Button>
        </>
      }
    >
      <div className="space-y-4 pt-2">
        {strategy.hint}
        <div className="flex flex-wrap items-center gap-3">
          <label className="btn cursor-pointer">
            {t('import.chooseFile')}
            <input
              type="file"
              accept={strategy.accept}
              className="sr-only"
              onChange={async (e) => {
                const f = e.target.files?.[0]
                if (!f) return
                const tx = await f.text()
                setName(f.name)
                setText(tx)
                check(f.name, tx)
                e.target.value = ''
              }}
            />
          </label>
          <span className="small muted">{t('import.orPaste')}</span>
        </div>
        <textarea
          className="input code"
          dir="ltr"
          style={{ minHeight: 120 }}
          aria-label={t('import.pasteLabel')}
          value={text}
          onChange={(e) => {
            setText(e.target.value)
            check(name, e.target.value)
          }}
        />

        {parsed && !parsed.ok && (
          <div role="alert" className="rounded-xl border p-3" style={{ borderColor: 'var(--danger-bg)' }}>
            <p className="mb-2 font-medium">{t('import.invalid')}</p>
            <ul className="small max-h-48 list-disc space-y-1 overflow-auto ps-5">
              {parsed.errors.map((er, i) => <li key={i} className="code" style={{ whiteSpace: 'pre-wrap' }}>{er}</li>)}
            </ul>
          </div>
        )}

        {parsed?.ok && info && (
          <div className="space-y-3">
            <div className="card">
              <h3 className="mb-2">{t('import.preview')}</h3>
              <ul className="list-disc space-y-1 ps-5">{info.lines.map((l, i) => <li key={i}>{l}</li>)}</ul>
            </div>
            {info.blockers?.map((b, i) => <Warning key={i}>{b}</Warning>)}
            {info.warnings?.map((w, i) => <Warning key={i}>{w}</Warning>)}
            {strategy.modes.length > 1 && (
              <fieldset className="space-y-2">
                <legend className="label">{t('import.mode')}</legend>
                {strategy.modes.map((m) => (
                  <label key={m} className="flex items-start gap-2">
                    <input type="radio" name="import-mode" className="mt-1" checked={mode === m} onChange={() => setMode(m)} />
                    <span>
                      <span className="font-medium">{t(`import.mode.${m}`)}</span>
                      <span className="small muted block">{t(`import.mode.${m}.hint`)}</span>
                    </span>
                  </label>
                ))}
              </fieldset>
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}
