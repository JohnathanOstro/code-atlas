import { useState, type ReactNode } from 'react'
import { AlertTriangle, Check, Clock, Copy, Snowflake, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cx, copyText } from '@/lib/utils'
import type { Priority, TaskStatus } from '@/domain/schemas'
import { Button } from './Button'
import { useToast } from './Feedback'

/* ---------- chips: always carry a text label; colour is never the only signal ---------- */
export const PRIORITY_CLASS: Record<Priority, string> = { low: 'chip-low', normal: 'chip-success', high: 'chip-warning', critical: 'chip-danger' }

export function PriorityChip({ priority }: { priority: Priority }) {
  const { t } = useTranslation()
  return <span className={cx('chip', PRIORITY_CLASS[priority])}>{t(`priority.${priority}`)}</span>
}

export function StatusChip({ status }: { status: TaskStatus }) {
  const { t } = useTranslation()
  return (
    <span className={cx('chip', status === 'completed' && 'chip-success', status === 'in_progress' && 'chip-info')}>
      {status === 'completed' && <Check size={12} aria-hidden />}
      {t(`status.${status}`)}
    </span>
  )
}

export function BlockedChip({ reason }: { reason?: string }) {
  const { t } = useTranslation()
  return (
    <span className="chip chip-blocked" title={reason || undefined}>
      <Snowflake size={12} aria-hidden />
      {t('task.blocked')}
    </span>
  )
}

export function OverdueChip() {
  const { t } = useTranslation()
  return (
    <span className="chip chip-overdue">
      <Clock size={12} aria-hidden />
      {t('task.overdue')}
    </span>
  )
}

export const TagChips = ({ tags, max = 3 }: { tags: string[]; max?: number }) => (
  <>
    {tags.slice(0, max).map((x) => (
      <span key={x} className="chip" dir="ltr">
        #{x}
      </span>
    ))}
    {tags.length > max && <span className="chip">+{tags.length - max}</span>}
  </>
)

/* ---------- progress, empty state, skeleton ---------- */
export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const { t } = useTranslation()
  return (
    <div className="flex items-center gap-2">
      <div className="progress flex-1" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} aria-label={label ?? t('common.progress')}>
        <span style={{ width: `${value}%` }} />
      </div>
      <span className="small muted w-9 text-end tabular-nums">{value}%</span>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, hint, action }: { icon: LucideIcon; title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-center">
      <Icon size={28} strokeWidth={1.5} className="muted" aria-hidden />
      <p className="font-medium">{title}</p>
      {hint && <p className="muted small max-w-sm">{hint}</p>}
      {action && <div className="mt-1">{action}</div>}
    </div>
  )
}

export const Skeleton = ({ className }: { className?: string }) => <div aria-hidden className={cx('skeleton', className)} />

export function Warning({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="flex gap-2 rounded-lg border p-3 small" style={{ borderColor: 'var(--warning-bg)' }}>
      <AlertTriangle size={16} aria-hidden className="mt-0.5 shrink-0" style={{ color: 'var(--warning-bg)' }} />
      <div>{children}</div>
    </div>
  )
}

/* ---------- form helpers ---------- */
export function Field({ label, error, hint, children, className }: { label: ReactNode; error?: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="label">{label}</span>
      {children}
      {hint && <span className="small muted mt-1 block">{hint}</span>}
      {error && (
        <span role="alert" className="field-error block">
          {error}
        </span>
      )}
    </label>
  )
}

export function Section({ title, action, children, className }: { title: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cx('panel', className)}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

/* ---------- code: always LTR, monospaced ---------- */
export const Code = ({ children, className }: { children: ReactNode; className?: string }) => (
  <code dir="ltr" className={cx('code', className)}>
    {children}
  </code>
)

export function CodeBlock({ text }: { text: string }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [done, setDone] = useState(false)
  return (
    <div className="relative">
      <pre dir="ltr" className="code-block code">
        {text}
      </pre>
      <Button
        size="sm"
        className="absolute end-2 top-2"
        onClick={async () => {
          const ok = await copyText(text)
          setDone(ok)
          toast(ok ? t('common.copied') : t('common.copyFailed'), { kind: ok ? 'success' : 'error' })
          setTimeout(() => setDone(false), 1500)
        }}
      >
        {done ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
        {t('common.copy')}
      </Button>
    </div>
  )
}

export function Tabs<T extends string>({ items, value, onChange, label }: { items: Array<{ id: T; label: string }>; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex border-b">
      {items.map((i) => (
        <button key={i.id} role="tab" type="button" className="tab" aria-selected={value === i.id} onClick={() => onChange(i.id)}>
          {i.label}
        </button>
      ))}
    </div>
  )
}
