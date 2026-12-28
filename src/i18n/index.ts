import { createI18n } from 'vue-i18n'
import type { MessageResolver, PathValue } from 'vue-i18n'
import { languages, isRtl } from './languages'

export { languages, isRtl }
export type { LanguageOption } from './languages'

export type MessageBundle = Record<string, string>

// Translation catalogs are separate async chunks. The UI only downloads the
// fallback English catalog and the selected locale instead of all 40+ catalogs
// during the initial application load.
const localeLoaders = import.meta.glob<{ default: MessageBundle }>('./locales/*.json')
const extraLoaders = import.meta.glob<{ default: MessageBundle }>('./web-extra/*.json')
const STORAGE_KEY = 'rnote-web-language'

export const availableCodes: string[] = languages.map((l) => l.code)

function resolveInitialLocale(): string {
  if (typeof localStorage !== 'undefined') {
    try {
      const saved = localStorage.getItem(STORAGE_KEY)
      if (saved && availableCodes.includes(saved)) return saved
    } catch {
      // Storage can be disabled by browser privacy settings.
    }
  }
  const navLangs: readonly string[] =
    typeof navigator !== 'undefined' && navigator.languages?.length
      ? navigator.languages
      : typeof navigator !== 'undefined'
        ? [navigator.language]
        : []
  for (const raw of navLangs) {
    const tag = (raw || '').replace(/_/g, '-')
    if (!tag) continue
    if (availableCodes.includes(tag)) return tag
    const lower = tag.toLowerCase()
    if (lower.startsWith('zh')) {
      if (/(tw|hk|mo|hant)/.test(lower)) return 'zh-Hant'
      return 'zh-Hans'
    }
    if (lower.startsWith('en')) return 'en'
    const primary = lower.split('-')[0]
    const match = availableCodes.find((c) => c.toLowerCase().split('-')[0] === primary)
    if (match) return match
  }
  return 'en'
}

export const initialLocale = resolveInitialLocale()

// Desktop strings contain full stops (e.g. "...raw input.",
// "...algorithms. Results..."). The default vue-i18n resolver treats "." as a
// nested-object path separator, which breaks those keys. Resolve flat keys by
// exact match instead.
const flatResolver: MessageResolver = (obj, path): PathValue => {
  if (!obj || typeof obj !== 'object') return null
  const rec = obj as Record<string, PathValue>
  // vue-i18n hands back the parsed path (an array once a key contains ".").
  // First try the original whole key so literal full-stop keys still resolve;
  // then fall back to a nested lookup for msgctxt-prefixed entries such as
  // "cursorType.Dot (Medium)", which the catalog normalises into nested objects.
  const whole = Array.isArray(path) ? path.join('.') : String(path)
  if (Object.prototype.hasOwnProperty.call(rec, whole)) return rec[whole]
  const segments = Array.isArray(path) ? path : String(path).split('.')
  let cur: unknown = rec
  for (const seg of segments) {
    if (cur && typeof cur === 'object' && Object.prototype.hasOwnProperty.call(cur, seg)) {
      cur = (cur as Record<string, unknown>)[String(seg)]
    } else {
      return null
    }
  }
  return typeof cur === 'string' || typeof cur === 'number' ? (cur as PathValue) : null
}

// GTK uses a leading/embedded underscore to mark the keyboard mnemonic. The web
// UI has no Alt+letter mnemonics, so strip markers from the translated string.
function stripMnemonic<T>(translated: T): T {
  if (typeof translated !== 'string') return translated
  return translated.replace(/__/g, '\u0000').replace(/_/g, '').replace(/\u0000/g, '_') as unknown as T
}

export const i18n = createI18n({
  legacy: false,
  locale: initialLocale,
  fallbackLocale: 'en',
  messageResolver: flatResolver,
  flatJson: true,
  postTranslation: stripMnemonic,
  missingWarn: false,
  fallbackWarn: false,
  messages: { en: {} }
})

const localePromises = new Map<string, Promise<void>>()
function loaderFor(code: string, loaders: Record<string, () => Promise<unknown>>, base: string) {
  return loaders[`${base}${code}.json`]
}

export function loadLocale(code: string): Promise<void> {
  const cached = localePromises.get(code)
  if (cached) return cached
  const loader = loaderFor(code, localeLoaders, './locales/')
  if (!loader) return Promise.reject(new Error(`No translation catalog found for locale "${code}"`))

  const extraLoader = loaderFor(code, extraLoaders, './web-extra/')
  const task = Promise.all([loader(), extraLoader ? extraLoader() : Promise.resolve(null)]).then(
    ([catalog, extra]) => {
      const base = (catalog as { default: MessageBundle }).default
      const additions = extra ? (extra as { default: MessageBundle }).default : {}
      i18n.global.setLocaleMessage(code, { ...base, ...additions })
    }
  )
  localePromises.set(code, task)
  // Permit a retry after a transient network/load failure.
  void task.catch(() => localePromises.delete(code))
  return task
}

/** Load the fallback and browser-selected catalogs before mounting the UI. */
export async function initializeI18n(): Promise<void> {
  await loadLocale('en')
  if (initialLocale !== 'en') await loadLocale(initialLocale)
  applyDocumentDirection(initialLocale)
}

type LocaleRef = { value: string }

export function currentLocale(): string {
  return (i18n.global.locale as unknown as LocaleRef).value
}

let localeRequest = 0
export async function setLocale(code: string): Promise<void> {
  if (!availableCodes.includes(code)) return
  const request = ++localeRequest
  try {
    await loadLocale(code)
  } catch (err) {
    console.warn(`Could not load translation catalog for ${code}.`, err)
    return
  }
  // Ignore a slower earlier chunk if the user has since selected another
  // language.
  if (request !== localeRequest) return
  ;(i18n.global.locale as unknown as LocaleRef).value = code
  applyDocumentDirection(code)
  try {
    localStorage.setItem(STORAGE_KEY, code)
  } catch {
    // Storage can be disabled by browser privacy settings.
  }
}

export function applyDocumentDirection(code: string = currentLocale()): void {
  if (typeof document === 'undefined') return
  document.documentElement.lang = code
  document.documentElement.dir = isRtl(code) ? 'rtl' : 'ltr'
}

// Helpers for entries that carry a gettext msgctxt in the upstream sources.
export const msgctx = {
  cursorType: (name: string): string => `cursorType.${name}`,
  dotDistribution: (name: string): string => `dotDistribution.${name}`,
  colorPart: (name: string): string => `colorPart.${name}`,
  word: (name: string): string => `word.${name}`
}
