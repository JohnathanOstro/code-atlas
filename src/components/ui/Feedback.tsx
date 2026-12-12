import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button, IconButton } from './Button'
import { Modal } from './Modal'

/* ---------- toasts ---------- */
interface ToastOpts {
  action?: { label: string; onClick: () => void }
  kind?: 'success' | 'error'
}
interface ToastItem extends ToastOpts {
  id: number
  message: string
}
type ToastFn = (message: string, opts?: ToastOpts) => void
const ToastCtx = createContext<ToastFn>(() => {})
export const useToast = (): ToastFn => useContext(ToastCtx)

/* ---------- confirmation dialogs ---------- */
interface ConfirmOpts {
  title: string
  message?: ReactNode
  confirmLabel?: string
  danger?: boolean
}
type ConfirmFn = (o: ConfirmOpts) => Promise<boolean>
const ConfirmCtx = createContext<ConfirmFn>(async () => false)
export const useConfirm = (): ConfirmFn => useContext(ConfirmCtx)

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const seq = useRef(0)
  const [pending, setPending] = useState<{ opts: ConfirmOpts; resolve: (v: boolean) => void } | null>(null)

  const dismiss = useCallback((id: number) => setToasts((l) => l.filter((x) => x.id !== id)), [])
  const toast = useCallback<ToastFn>(
    (message, opts) => {
      const id = ++seq.current
      setToasts((l) => [...l.slice(-3), { id, message, ...opts }])
      setTimeout(() => dismiss(id), opts?.action ? 9000 : 5000)
    },
    [dismiss],
  )
  const confirm = useCallback<ConfirmFn>((opts) => new Promise<boolean>((resolve) => setPending({ opts, resolve })), [])
  const settle = (v: boolean) => {
    pending?.resolve(v)
    setPending(null)
  }
  const confirmValue = useMemo(() => confirm, [confirm])

  return (
    <ToastCtx.Provider value={toast}>
      <ConfirmCtx.Provider value={confirmValue}>
        {children}
        {createPortal(
          <div className="toast-region" role="status" aria-live="polite">
            {toasts.map((x) => (
              <div key={x.id} className="toast" data-kind={x.kind}>
                <span>{x.message}</span>
                {x.action && (
                  <Button
                    size="sm"
                    onClick={() => {
                      x.action?.onClick()
                      dismiss(x.id)
                    }}
                  >
                    {x.action.label}
                  </Button>
                )}
                <IconButton label={t('common.close')} size="sm" onClick={() => dismiss(x.id)}>
                  <X size={16} aria-hidden />
                </IconButton>
              </div>
            ))}
          </div>,
          document.body,
        )}
        <Modal
          open={!!pending}
          onClose={() => settle(false)}
          title={pending?.opts.title ?? ''}
          dismissOnBackdrop
          footer={
            <>
              <Button data-autofocus onClick={() => settle(false)}>
                {t('common.cancel')}
              </Button>
              <Button variant={pending?.opts.danger ? 'danger' : 'primary'} onClick={() => settle(true)}>
                {pending?.opts.confirmLabel ?? t('common.confirm')}
              </Button>
            </>
          }
        >
          {pending?.opts.message && <div className="muted">{pending.opts.message}</div>}
        </Modal>
      </ConfirmCtx.Provider>
    </ToastCtx.Provider>
  )
}
