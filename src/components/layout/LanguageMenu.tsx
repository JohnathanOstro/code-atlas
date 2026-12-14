import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LOCALES, getLocale, localeLabel, setLanguage } from '@/i18n'
import { cx } from '@/lib/utils'

/**
 * Language selector: a menu button with bundled SVG flags. Flags are decorative; the language name is the label.
 * Keyboard: Enter/Space/Arrow keys open it, arrows/Home/End move, letters jump, Enter/Space choose, Escape closes.
 */
export function LanguageMenu({ className }: { className?: string }) {
  const { t, i18n } = useTranslation()
  const current = getLocale(i18n.language)
  const [open, setOpen] = useState(false)
  const [index, setIndex] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const items = useRef<Array<HTMLLIElement | null>>([])
  const menuId = useId()

  const openMenu = (at?: number) => {
    setIndex(at ?? LOCALES.findIndex((l) => l.id === current.id))
    setOpen(true)
  }
  const close = (returnFocus = true) => {
    setOpen(false)
    if (returnFocus) button.current?.focus()
  }
  const choose = (i: number) => {
    void setLanguage(LOCALES[i].id)
    close()
  }

  useEffect(() => {
    if (open) items.current[index]?.focus()
  }, [open, index])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) close(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  function onMenuKey(e: React.KeyboardEvent) {
    const last = LOCALES.length - 1
    const move = (i: number) => {
      e.preventDefault()
      setIndex(i)
    }
    if (e.key === 'ArrowDown') move(index === last ? 0 : index + 1)
    else if (e.key === 'ArrowUp') move(index === 0 ? last : index - 1)
    else if (e.key === 'Home') move(0)
    else if (e.key === 'End') move(last)
    else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      close()
    } else if (e.key === 'Tab') close(false)
    else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      choose(index)
    } else if (e.key.length === 1) {
      const n = LOCALES.findIndex((l, i) => i > index && l.name.toLowerCase().startsWith(e.key.toLowerCase()))
      const any = n >= 0 ? n : LOCALES.findIndex((l) => l.name.toLowerCase().startsWith(e.key.toLowerCase()))
      if (any >= 0) move(any)
    }
  }

  return (
    <div ref={root} className={cx('relative', className)}>
      <button
        ref={button}
        type="button"
        className="btn gap-2"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-label={`${t('settings.language')}: ${localeLabel(current)}`}
        onClick={() => (open ? close(false) : openMenu())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            openMenu()
          }
        }}
      >
        <img src={current.flag} alt="" aria-hidden width={20} height={15} className="rounded-[2px]" style={{ width: 20, height: 15, objectFit: 'cover' }} />
        <span lang={current.language}>{localeLabel(current)}</span>
        <ChevronDown size={14} aria-hidden />
      </button>
      {open && (
        <ul id={menuId} role="menu" aria-label={t('settings.language')} className="absolute end-0 z-40 mt-1 min-w-52 rounded-xl border bg-surface p-1 shadow-lg" onKeyDown={onMenuKey}>
          {LOCALES.map((l, i) => (
            <li
              key={l.id}
              ref={(el) => {
                items.current[i] = el
              }}
              role="menuitemradio"
              aria-checked={l.id === current.id}
              tabIndex={i === index ? 0 : -1}
              lang={l.language}
              dir={l.dir}
              className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 hover:bg-elevated focus:bg-elevated"
              onClick={() => choose(i)}
            >
              <img src={l.flag} alt="" aria-hidden width={20} height={15} loading="lazy" style={{ width: 20, height: 15, objectFit: 'cover', borderRadius: 2 }} />
              <span className="flex-1">{localeLabel(l)}</span>
              {l.id === current.id && <Check size={16} aria-hidden />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
