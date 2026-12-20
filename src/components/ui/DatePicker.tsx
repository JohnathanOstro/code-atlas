import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { getLocale, intlTag } from '@/i18n/locales'
import { addDays, formatDate, isDateOnly, todayLocal } from '@/lib/dates'
import { cx } from '@/lib/utils'
import { Button, IconButton } from './Button'

const pad = (n: number) => String(n).padStart(2, '0')
const parts = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return { y, m: m - 1, d }
}
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`
const weekday = (y: number, m: number, d: number) => new Date(Date.UTC(y, m, d)).getUTCDay()
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate()

/** Move by whole months, keeping the day number where possible (31 Jan + 1 month = 28/29 Feb). */
function addMonths(s: string, n: number): string {
  const { y, m, d } = parts(s)
  const total = y * 12 + m + n
  const ny = Math.floor(total / 12)
  const nm = ((total % 12) + 12) % 12
  return iso(ny, nm, Math.min(d, daysIn(ny, nm)))
}

const WIDTH = 304

interface Props {
  /** Date-only value `YYYY-MM-DD`, or an empty string. The stored format never changes with the language. */
  value: string
  onChange: (value: string) => void
  disabled?: boolean
}

/**
 * Calendar picker that follows the interface language: the first day of the week and the weekend come from the
 * locale registry (Friday and Saturday for Hebrew, Saturday and Sunday for most other locales). The browser's native
 * date picker cannot do this, so we draw our own. The value is always a date-only string; nothing is converted.
 */
export function DatePicker({ value, onChange, disabled }: Props) {
  const { t, i18n } = useTranslation()
  const info = getLocale(i18n.language)
  const tag = intlTag(i18n.language)
  const [open, setOpen] = useState(false)
  const [focus, setFocus] = useState(todayLocal())
  const [pos, setPos] = useState({ top: 0, left: 0 })
  const trigger = useRef<HTMLButtonElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const today = todayLocal()

  const close = (returnFocus = true) => {
    setOpen(false)
    if (returnFocus) trigger.current?.focus()
  }
  const choose = (v: string) => {
    onChange(v)
    close()
  }

  // Position the popup next to the trigger (and flip it above when there is no room below).
  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const r = trigger.current?.getBoundingClientRect()
      if (!r) return
      const h = pop.current?.offsetHeight ?? 360
      let top = r.bottom + 4
      if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 4)
      const rtl = info.dir === 'rtl'
      let left = rtl ? r.right - WIDTH : r.left
      left = Math.min(Math.max(8, left), Math.max(8, window.innerWidth - WIDTH - 8))
      setPos({ top, left })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, info.dir, focus])

  // Keep keyboard focus on the focused day.
  useEffect(() => {
    if (open) pop.current?.querySelector<HTMLElement>(`[data-date="${focus}"]`)?.focus()
  }, [open, focus])

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      const el = e.target as Node
      if (!pop.current?.contains(el) && !trigger.current?.contains(el)) close(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  function openPicker() {
    setFocus(isDateOnly(value) ? value : today)
    setOpen(true)
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      return close()
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      return close()
    }
    if (!(e.target as HTMLElement).closest('[data-date]')) return // arrows on the month buttons do their normal thing
    const h = info.dir === 'rtl' ? -1 : 1 // in right-to-left layouts the right-hand cell is the earlier day
    const { y, m, d } = parts(focus)
    const offset = (weekday(y, m, d) - info.firstDay + 7) % 7
    const next: Record<string, string> = {
      ArrowRight: addDays(focus, h),
      ArrowLeft: addDays(focus, -h),
      ArrowDown: addDays(focus, 7),
      ArrowUp: addDays(focus, -7),
      PageDown: addMonths(focus, 1),
      PageUp: addMonths(focus, -1),
      Home: addDays(focus, -offset),
      End: addDays(focus, 6 - offset),
    }
    if (next[e.key]) {
      e.preventDefault()
      setFocus(next[e.key])
    }
  }

  const { y: vy, m: vm } = parts(focus)
  const lead = (weekday(vy, vm, 1) - info.firstDay + 7) % 7
  const cells: Array<number | null> = [...Array(lead).fill(null), ...Array.from({ length: daysIn(vy, vm) }, (_, i) => i + 1)]
  while (cells.length % 7) cells.push(null)
  const order = Array.from({ length: 7 }, (_, i) => (info.firstDay + i) % 7)
  const compact = info.language === 'he' || info.language === 'ar'
  const dayName = (dow: number, style: 'narrow' | 'short' | 'long') => new Intl.DateTimeFormat(tag, { weekday: style, timeZone: 'UTC' }).format(new Date(Date.UTC(2023, 0, 1 + dow))) // 1 Jan 2023 is a Sunday
  const monthLabel = new Intl.DateTimeFormat(tag, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(vy, vm, 1)))
  const full = (d: number) => new Intl.DateTimeFormat(tag, { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(Date.UTC(vy, vm, d)))
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))

  return (
    <>
      <button
        ref={trigger}
        type="button"
        disabled={disabled}
        className={cx('input flex items-center justify-between gap-2 text-start', !value && 'muted')}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => (open ? close(false) : openPicker())}
      >
        <span dir="auto" className="tabular-nums">{value ? formatDate(value, i18n.language) : t('datepicker.choose')}</span>
        <CalendarDays size={16} aria-hidden className="shrink-0" />
      </button>
      {open &&
        createPortal(
          <div ref={pop} data-popup role="dialog" aria-label={t('datepicker.calendar')} className="datepicker" style={{ top: pos.top, left: pos.left, width: WIDTH }} onKeyDown={onKey}>
            <div className="mb-2 flex items-center justify-between gap-2">
              <IconButton size="sm" label={t('datepicker.previousMonth')} onClick={() => setFocus(addMonths(focus, -1))}>
                <ChevronLeft size={18} className="rtl:-scale-x-100" aria-hidden />
              </IconButton>
              <div aria-live="polite" className="font-semibold">{monthLabel}</div>
              <IconButton size="sm" label={t('datepicker.nextMonth')} onClick={() => setFocus(addMonths(focus, 1))}>
                <ChevronRight size={18} className="rtl:-scale-x-100" aria-hidden />
              </IconButton>
            </div>
            <div role="grid" aria-label={monthLabel}>
              <div role="row" className="grid grid-cols-7">
                {order.map((dow) => (
                  <div key={dow} role="columnheader" aria-label={dayName(dow, 'long')} data-weekend={info.weekend.includes(dow)} className="dp-head">
                    {dayName(dow, compact ? 'narrow' : 'short')}
                  </div>
                ))}
              </div>
              {weeks.map((week, wi) => (
                <div key={wi} role="row" className="grid grid-cols-7">
                  {week.map((d, ci) => {
                    if (d === null) return <div key={ci} role="gridcell" aria-hidden />
                    const date = iso(vy, vm, d)
                    const weekend = info.weekend.includes(order[ci])
                    return (
                      <div key={ci} role="gridcell" aria-selected={date === value}>
                        <button
                          type="button"
                          className="dp-day"
                          data-date={date}
                          data-weekend={weekend}
                          data-today={date === today}
                          aria-label={weekend ? `${full(d)}, ${t('datepicker.weekend')}` : full(d)}
                          aria-pressed={date === value}
                          aria-current={date === today ? 'date' : undefined}
                          tabIndex={date === focus ? 0 : -1}
                          onClick={() => choose(date)}
                        >
                          {d}
                        </button>
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
            <div className="mt-2 flex justify-between gap-2">
              <Button size="sm" onClick={() => choose(today)}>{t('datepicker.today')}</Button>
              <Button size="sm" variant="ghost" disabled={!value} onClick={() => choose('')}>{t('datepicker.clear')}</Button>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
