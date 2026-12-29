import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import en from './locales/en.json'
import cs from './locales/cs.json'
import de from './locales/de.json'
import fr from './locales/fr.json'
import es from './locales/es.json'
import it from './locales/it.json'
import pt from './locales/pt.json'
import pl from './locales/pl.json'
import nl from './locales/nl.json'
import sv from './locales/sv.json'
import ru from './locales/ru.json'
import uk from './locales/uk.json'
import ja from './locales/ja.json'
import ko from './locales/ko.json'
import zhCN from './locales/zh-CN.json'
import zhTW from './locales/zh-TW.json'
import ar from './locales/ar.json'
import hi from './locales/hi.json'
import tr from './locales/tr.json'

const STORAGE_KEY = 'nocturne:locale:v1'

const MESSAGES = {
  en, cs, de, fr, es, it, pt, pl, nl, sv, ru, uk, ja, ko, 'zh-CN': zhCN, 'zh-TW': zhTW, ar, hi, tr,
}

export const LANGUAGES = [
  { code: 'en', name: 'English', dir: 'ltr' },
  { code: 'cs', name: 'Čeština', dir: 'ltr' },
  { code: 'de', name: 'Deutsch', dir: 'ltr' },
  { code: 'fr', name: 'Français', dir: 'ltr' },
  { code: 'es', name: 'Español', dir: 'ltr' },
  { code: 'it', name: 'Italiano', dir: 'ltr' },
  { code: 'pt', name: 'Português', dir: 'ltr' },
  { code: 'pl', name: 'Polski', dir: 'ltr' },
  { code: 'nl', name: 'Nederlands', dir: 'ltr' },
  { code: 'sv', name: 'Svenska', dir: 'ltr' },
  { code: 'ru', name: 'Русский', dir: 'ltr' },
  { code: 'uk', name: 'Українська', dir: 'ltr' },
  { code: 'ja', name: '日本語', dir: 'ltr' },
  { code: 'ko', name: '한국어', dir: 'ltr' },
  { code: 'zh-CN', name: '简体中文', dir: 'ltr' },
  { code: 'zh-TW', name: '繁體中文', dir: 'ltr' },
  { code: 'ar', name: 'العربية', dir: 'rtl' },
  { code: 'hi', name: 'हिन्दी', dir: 'ltr' },
  { code: 'tr', name: 'Türkçe', dir: 'ltr' },
]

const SUPPORTED = new Set(LANGUAGES.map((language) => language.code))

function detectLocale() {
  if (typeof window === 'undefined') return 'en'
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY)
    if (stored && SUPPORTED.has(stored)) return stored
  } catch {
    // Storage may be unavailable; fall back to the browser language.
  }

  const candidates = navigator.languages?.length ? navigator.languages : [navigator.language]
  for (const raw of candidates) {
    if (!raw) continue
    const tag = String(raw).replace('_', '-')
    if (SUPPORTED.has(tag)) return tag
    const lower = tag.toLowerCase()
    if (lower.startsWith('zh-tw') || lower.startsWith('zh-hk') || lower.startsWith('zh-hant')) return 'zh-TW'
    if (lower.startsWith('zh')) return 'zh-CN'
    const base = lower.split('-')[0]
    if (SUPPORTED.has(base)) return base
  }
  return 'en'
}

function lookup(messages, key) {
  return key.split('.').reduce((value, part) => (value && typeof value === 'object' ? value[part] : undefined), messages)
}

function interpolate(template, vars) {
  if (!vars) return template
  return template.replace(/\{(\w+)\}/g, (match, name) => (
    Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match
  ))
}

export const I18nContext = createContext(null)

export function I18nProvider({ children }) {
  const [locale, setLocaleState] = useState(detectLocale)

  useEffect(() => {
    const meta = LANGUAGES.find((language) => language.code === locale) || LANGUAGES[0]
    document.documentElement.lang = meta.code
    document.documentElement.dir = meta.dir
  }, [locale])

  const setLocale = useCallback((next) => {
    if (!SUPPORTED.has(next)) return
    setLocaleState(next)
    try {
      window.localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // The language still applies for this session when storage is blocked.
    }
  }, [])

  const t = useCallback((key, vars) => {
    const active = MESSAGES[locale] || en
    const value = lookup(active, key)
    const template = typeof value === 'string' ? value : lookup(en, key)
    if (typeof template !== 'string') return key
    return interpolate(template, vars)
  }, [locale])

  const value = useMemo(() => ({ locale, setLocale, t, languages: LANGUAGES }), [locale, setLocale, t])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n must be used inside I18nProvider')
  return value
}
