import usFlag from 'flag-icons/flags/4x3/us.svg'
import gbFlag from 'flag-icons/flags/4x3/gb.svg'
import ilFlag from 'flag-icons/flags/4x3/il.svg'
import saFlag from 'flag-icons/flags/4x3/sa.svg'
import deFlag from 'flag-icons/flags/4x3/de.svg'
import frFlag from 'flag-icons/flags/4x3/fr.svg'
import itFlag from 'flag-icons/flags/4x3/it.svg'
import esFlag from 'flag-icons/flags/4x3/es.svg'
import ruFlag from 'flag-icons/flags/4x3/ru.svg'

/**
 * Central locale registry. To add an interface language: add one entry here and a translation folder in
 * src/i18n/<id>/ (see CONTRIBUTING.md). Nothing else in the app needs to change.
 *
 * Identifiers follow ISO 639-1 (language), ISO 3166-1 alpha-2 (region) and BCP 47 (combined).
 * A region is part of the id only where a regional variant is needed (en-US, en-GB).
 */
export type LocaleId = 'he' | 'ar' | 'en-US' | 'en-GB' | 'de' | 'fr' | 'it' | 'es' | 'ru'

export interface LocaleInfo {
  id: LocaleId
  /** ISO 639-1 language code. */
  language: string
  /** ISO 3166-1 alpha-2 region, only for regional variants. */
  region?: string
  /** BCP 47 tag used with Intl for dates, times and relative times. */
  intl: string
  dir: 'ltr' | 'rtl'
  /** First day of the week in calendars: 0 = Sunday … 6 = Saturday. */
  firstDay: number
  /** Weekend days, 0 = Sunday … 6 = Saturday (Friday and Saturday in Israel and Saudi Arabia). */
  weekend: number[]
  /** Language name written in that language. */
  name: string
  /** Shown in brackets only to tell regional variants apart. */
  variant?: string
  /** Decorative bundled SVG flag (never relied on to convey meaning). */
  flag: string
}

export const LOCALES: LocaleInfo[] = [
  { id: 'he', language: 'he', intl: 'he-IL', dir: 'rtl', firstDay: 0, weekend: [5, 6], name: 'עברית', flag: ilFlag },
  // Arabic: Gregorian calendar and Latin digits so dates match the rest of the interface (ar-SA defaults to the Hijri calendar).
  { id: 'ar', language: 'ar', intl: 'ar-SA-u-ca-gregory-nu-latn', dir: 'rtl', firstDay: 0, weekend: [5, 6], name: 'العربية', flag: saFlag },
  { id: 'en-US', language: 'en', region: 'US', intl: 'en-US', dir: 'ltr', firstDay: 0, weekend: [0, 6], name: 'English', variant: 'US', flag: usFlag },
  { id: 'en-GB', language: 'en', region: 'GB', intl: 'en-GB', dir: 'ltr', firstDay: 1, weekend: [0, 6], name: 'English', variant: 'UK', flag: gbFlag },
  { id: 'de', language: 'de', intl: 'de-DE', dir: 'ltr', firstDay: 1, weekend: [0, 6], name: 'Deutsch', flag: deFlag },
  { id: 'fr', language: 'fr', intl: 'fr-FR', dir: 'ltr', firstDay: 1, weekend: [0, 6], name: 'Français', flag: frFlag },
  { id: 'it', language: 'it', intl: 'it-IT', dir: 'ltr', firstDay: 1, weekend: [0, 6], name: 'Italiano', flag: itFlag },
  { id: 'es', language: 'es', intl: 'es-ES', dir: 'ltr', firstDay: 1, weekend: [0, 6], name: 'Español', flag: esFlag },
  { id: 'ru', language: 'ru', intl: 'ru-RU', dir: 'ltr', firstDay: 1, weekend: [0, 6], name: 'Русский', flag: ruFlag }
]

export const DEFAULT_LOCALE: LocaleId = 'en-US'

/**
 * Accepts any stored or typed value (legacy "en", "he-IL", "ar-SA", "de-de", …) and returns a supported locale id.
 * Unknown values fall back to the default.
 */
export function normalizeLocale(value?: string | null): LocaleId {
  if (!value) return DEFAULT_LOCALE
  const v = value.replace('_', '-')
  const exact = LOCALES.find((l) => l.id.toLowerCase() === v.toLowerCase())
  if (exact) return exact.id
  const lang = v.split('-')[0].toLowerCase()
  if (lang === 'en') return v.toLowerCase().endsWith('-gb') ? 'en-GB' : 'en-US'
  return LOCALES.find((l) => l.language === lang)?.id ?? DEFAULT_LOCALE
}

export const getLocale = (value?: string | null): LocaleInfo => LOCALES.find((l) => l.id === normalizeLocale(value))!

export const localeLabel = (l: LocaleInfo): string => (l.variant ? `${l.name} (${l.variant})` : l.name)

/** The BCP 47 tag to hand to Intl for a locale id (or any tag such as "he-IL" or "ar-SA"). */
export const intlTag = (value?: string | null): string => getLocale(value ?? activeLocale).intl

let activeLocale: LocaleId = DEFAULT_LOCALE
export const setActiveLocale = (value: string): void => {
  activeLocale = normalizeLocale(value)
}
export const getActiveLocale = (): LocaleId => activeLocale
