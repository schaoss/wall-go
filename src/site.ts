import en from './locales/en.json' with { type: 'json' }
import zhHant from './locales/zh-Hant.json' with { type: 'json' }
import zhHans from './locales/zh-Hans.json' with { type: 'json' }
import es from './locales/es.json' with { type: 'json' }
import ja from './locales/ja.json' with { type: 'json' }
import ko from './locales/ko.json' with { type: 'json' }

export const languages = [
  { code: 'en', label: 'English', locale: 'en_US', translation: en },
  { code: 'es', label: 'Español', locale: 'es_ES', translation: es },
  { code: 'ko', label: '한국어', locale: 'ko_KR', translation: ko },
  { code: 'ja', label: '日本語', locale: 'ja_JP', translation: ja },
  { code: 'zh-Hans', label: '简体中文', locale: 'zh_CN', translation: zhHans },
  { code: 'zh-Hant', label: '繁體中文', locale: 'zh_TW', translation: zhHant },
] as const

export type Language = (typeof languages)[number]
export const origin = 'https://wallgo.garyc.fyi/'
export const shareImage = (language: Language) =>
  language.code === 'en' ? 'share.png' : 'share-' + language.code + '.png'
export const directory = (language: Language) => (language.code === 'en' ? '' : language.code + '/')

export function detectLanguage(preferences: readonly string[]) {
  for (const value of preferences) {
    const tags = value.toLowerCase().split(/[-_]/)
    if (tags[0] === 'zh') {
      const traditional =
        tags.includes('hant') ||
        (!tags.includes('hans') && tags.some((tag) => ['tw', 'hk', 'mo'].includes(tag)))
      return traditional ? 'zh-Hant' : 'zh-Hans'
    }
    const match = languages.find(({ code }) => code === tags[0])
    if (match) return match.code
  }
  return 'en'
}

// The static build and in-game language changes update the same elements.
export function localize(
  doc: Document,
  lang: Language,
  guide?: { title: string; description: string },
) {
  const { alt } = lang.translation.seo
  const { title, description } = guide ?? lang.translation.seo
  const url = origin + directory(lang) + (guide ? 'rules/' : '')
  doc.documentElement.lang = lang.code
  doc.title = title
  doc.querySelector('link[rel=canonical]')!.setAttribute('href', url)
  const image = origin + shareImage(lang)
  const metadata = {
    'og:image': image,
    'twitter:image': image,
    description,
    'og:title': title,
    'og:description': description,
    'og:url': url,
    'og:locale': lang.locale,
    'og:image:alt': alt,
    'twitter:title': title,
    'twitter:description': description,
    'twitter:image:alt': alt,
  }
  for (const [key, value] of Object.entries(metadata)) {
    const attribute = key.startsWith('og:') ? 'property' : 'name'
    doc.querySelector('meta[' + attribute + '="' + key + '"]')!.setAttribute('content', value)
  }
}
