import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'

export type Lang = 'en' | 'he'
export const LANGS: Lang[] = ['en', 'he']

type Dict = Record<string, string>
type Mods = Record<string, { default: Dict }>
const merge = (mods: Mods): Dict => Object.assign({}, ...Object.values(mods).map((m) => m.default))
export const en = merge(import.meta.glob('./en/*.ts', { eager: true }) as Mods)
export const he = merge(import.meta.glob('./he/*.ts', { eager: true }) as Mods)

const stored = (): Lang => {
  try {
    return localStorage.getItem('ca.lang') === 'he' ? 'he' : 'en'
  } catch {
    return 'en'
  }
}

/** Direction follows the language immediately: Hebrew is RTL, English is LTR. */
export function applyDirection(lang: string): void {
  const el = document.documentElement
  el.lang = lang
  el.dir = lang === 'he' ? 'rtl' : 'ltr'
}

void i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, he: { translation: he } },
  lng: stored(),
  fallbackLng: 'en',
  keySeparator: false,
  nsSeparator: false,
  interpolation: { escapeValue: false },
  returnNull: false,
  initAsync: false,
})
i18n.on('languageChanged', applyDirection)
applyDirection(i18n.language)

export function setLanguage(lang: Lang): Promise<unknown> {
  try {
    localStorage.setItem('ca.lang', lang)
  } catch {
    /* preference only */
  }
  return i18n.changeLanguage(lang)
}

export default i18n
