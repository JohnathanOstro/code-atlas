import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { IconButton } from './Button'

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type=hidden]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
const stack: symbol[] = []
let inertCount = 0

interface ModalProps {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
  footer?: ReactNode
  variant?: 'center' | 'side'
  wide?: boolean
  dismissOnBackdrop?: boolean
}

/**
 * Accessible dialog: traps focus, closes on Escape, makes the rest of the app inert while open,
 * and returns focus to the element that opened it.
 */
export function Modal({ open, onClose, title, children, footer, variant = 'center', wide, dismissOnBackdrop }: ModalProps) {
  const { t } = useTranslation()
  const ref = useRef<HTMLDivElement>(null)
  const closeRef = useRef(onClose)
  closeRef.current = onClose
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const el = ref.current
    if (!el) return
    const token = Symbol('modal')
    stack.push(token)
    const prev = document.activeElement as HTMLElement | null
    const root = document.getElementById('root')
    inertCount++
    root?.setAttribute('inert', '')
    const first =
      el.querySelector<HTMLElement>('[data-autofocus]') ??
      el.querySelector<HTMLElement>('input:not([type=hidden]):not([disabled]), textarea:not([disabled]), select:not([disabled])') ??
      el.querySelector<HTMLElement>('button, [href]') ??
      el
    first.focus()

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== token) return
      if ((e.target as Element | null)?.closest?.('[data-popup]')) return // e.g. the date picker handles its own keys
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        closeRef.current()
      } else if (e.key === 'Tab') {
        const f = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE))
        if (!f.length) return e.preventDefault()
        const a = document.activeElement
        if (e.shiftKey && (a === f[0] || !el.contains(a))) {
          e.preventDefault()
          f[f.length - 1].focus()
        } else if (!e.shiftKey && (a === f[f.length - 1] || !el.contains(a))) {
          e.preventDefault()
          f[0].focus()
        }
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      stack.splice(stack.indexOf(token), 1)
      if (--inertCount === 0) root?.removeAttribute('inert')
      prev?.focus?.()
    }
  }, [open])

  if (!open) return null
  return createPortal(
    <div
      className="backdrop"
      data-variant={variant}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && (dismissOnBackdrop ?? variant === 'side')) onClose()
      }}
    >
      <div ref={ref} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className="modal" data-variant={variant} data-wide={wide ? 'true' : undefined}>
        <div className="modal-head">
          <h2 id={titleId}>{title}</h2>
          <IconButton label={t('common.close')} size="sm" onClick={onClose}>
            <X size={18} aria-hidden />
          </IconButton>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>,
    document.body,
  )
}
