import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import { DEFAULT_LOCALE, getLocale, normalizeLocale, setActiveLocale, type LocaleId } from './locales'

export * from './locales'

type Dict = Record<string, string>
type Mods = Record<string, { default: Dict }>
const merge = (mods: Mods): Dict => Object.assign({}, ...Object.values(mods).map((m) => m.default))

/** English (US) is the source of truth; every other locale must define exactly the same keys (checked by tests). */
export const en = merge(import.meta.glob('./en/*.ts', { eager: true }) as Mods)
const enGB: Dict = { ...en, ...merge(import.meta.glob('./en-GB/*.ts', { eager: true }) as Mods) } // spelling overrides only
export const translations: Record<LocaleId, Dict> = {
  'en-US': en,
  'en-GB': enGB,
  he: merge(import.meta.glob('./he/*.ts', { eager: true }) as Mods),
  ar: merge(import.meta.glob('./ar/*.ts', { eager: true }) as Mods),
  de: merge(import.meta.glob('./de/*.ts', { eager: true }) as Mods),
  fr: merge(import.meta.glob('./fr/*.ts', { eager: true }) as Mods),
  it: merge(import.meta.glob('./it/*.ts', { eager: true }) as Mods),
  es: merge(import.meta.glob('./es/*.ts', { eager: true }) as Mods),
  ru: merge(import.meta.glob('./ru/*.ts', { eager: true }) as Mods)
}
export const he = translations.he

const stored = (): LocaleId => {
  try {
    return normalizeLocale(localStorage.getItem('ca.lang')) // also migrates the v0.1 values "en" and "he"
  } catch {
    return DEFAULT_LOCALE
  }
}

/** Direction and the document language follow the selected locale immediately. */
export function applyDirection(locale: string): void {
  const info = getLocale(locale)
  setActiveLocale(info.id)
  const el = document.documentElement
  el.lang = info.id
  el.dir = info.dir
}

void i18n.use(initReactI18next).init({
  resources: Object.fromEntries(Object.entries(translations).map(([id, translation]) => [id, { translation }])),
  lng: stored(),
  fallbackLng: DEFAULT_LOCALE,
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false },
  returnNull: false,
  initAsync: false,
})
i18n.on('languageChanged', applyDirection)
applyDirection(i18n.language)

export function setLanguage(locale: LocaleId): Promise<unknown> {
  try {
    localStorage.setItem('ca.lang', locale)
  } catch {
    /* preference only */
  }
  return i18n.changeLanguage(locale)
}

export default i18n
