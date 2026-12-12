import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { cx } from '@/lib/utils'

type Variant = 'secondary' | 'primary' | 'ghost' | 'danger'
type Size = 'sm' | 'md'

const cls = (variant: Variant, size: Size, extra?: string) =>
  cx('btn', variant === 'primary' && 'btn-primary', variant === 'ghost' && 'btn-ghost', variant === 'danger' && 'btn-danger', size === 'sm' && 'btn-sm', extra)

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: Size }

export const Button = forwardRef<HTMLButtonElement, BtnProps>(function Button({ variant = 'secondary', size = 'md', className, type = 'button', ...p }, ref) {
  return <button ref={ref} type={type} className={cls(variant, size, className)} {...p} />
})

export const IconButton = forwardRef<HTMLButtonElement, BtnProps & { label: string }>(function IconButton(
  { variant = 'ghost', size = 'md', className, label, type = 'button', ...p },
  ref,
) {
  return <button ref={ref} type={type} aria-label={label} title={label} className={cls(variant, size, cx('btn-icon', className))} {...p} />
})

export function LinkButton({ variant = 'secondary', size = 'md', className, children, ...p }: LinkProps & { variant?: Variant; size?: Size; children: ReactNode }) {
  return (
    <Link className={cls(variant, size, className)} {...p}>
      {children}
    </Link>
  )
}
