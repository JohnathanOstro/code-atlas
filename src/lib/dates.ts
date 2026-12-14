import { intlTag } from '@/i18n/locales'

const RE = /^(\d{4})-(\d{2})-(\d{2})$/

/** True for a real calendar date written as YYYY-MM-DD (no time, no timezone). */
export function isDateOnly(s: unknown): s is string {
  if (typeof s !== 'string') return false
  const m = RE.exec(s)
  if (!m) return false
  const y = +m[1]
  const mo = +m[2]
  const d = +m[3]
  const dt = new Date(Date.UTC(y, mo - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d
}

const p2 = (n: number) => String(n).padStart(2, '0')

/** Today's calendar date on this device, as YYYY-MM-DD. */
export function todayLocal(now: Date = new Date()): string {
  return `${now.getFullYear()}-${p2(now.getMonth() + 1)}-${p2(now.getDate())}`
}

/**
 * Display a date-only value (YYYY-MM-DD) using the selected locale. The value is formatted as a plain calendar
 * date in UTC, so it never shifts with the device time zone and is never converted.
 */
export function formatDate(s?: string | null, locale?: string): string {
  if (!s || !isDateOnly(s)) return ''
  const [y, m, d] = s.split('-').map(Number)
  return new Intl.DateTimeFormat(intlTag(locale), { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)))
}

export function addDays(s: string, n: number): string {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

/** Display a stored ISO UTC timestamp using the selected locale in the device's local time zone (or an explicit one). */
export function formatDateTime(iso: string, locale?: string, timeZone?: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat(intlTag(locale), { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', timeZone }).format(d)
}

export function relativeTime(iso: string, locale?: string, now: number = Date.now()): string {
  const diff = new Date(iso).getTime() - now
  if (Number.isNaN(diff)) return ''
  const rtf = new Intl.RelativeTimeFormat(intlTag(locale), { numeric: 'auto' })
  const abs = Math.abs(diff)
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['day', 86_400_000],
    ['hour', 3_600_000],
    ['minute', 60_000],
  ]
  for (const [unit, ms] of units) if (abs >= ms) return rtf.format(Math.round(diff / ms), unit)
  return rtf.format(0, 'minute')
}

/** The local calendar date of a stored UTC timestamp, formatted for the selected locale. */
export function formatLocalDate(iso: string, locale?: string): string {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : formatDate(todayLocal(d), locale)
}
