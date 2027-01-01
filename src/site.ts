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
export const shareImage = (language: Language, guide = false) =>
  (guide ? 'share-rules' : 'share') + (language.code === 'en' ? '' : '-' + language.code) + '.png'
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
  guide?: { title: string; description: string; alt: string; heading: string },
) {
  const { title, description, alt } = guide ?? lang.translation.seo
  const home = origin + directory(lang)
  const rulesUrl = home + 'rules/'
  const url = guide ? rulesUrl : home
  doc.documentElement.lang = lang.code
  doc.title = title
  doc.querySelector('link[rel=canonical]')!.setAttribute('href', url)
  const image = origin + shareImage(lang, !!guide)
  const json = doc.querySelector('script[type="application/ld+json"]')
  if (json) {
    const author = {
      '@type': 'Person',
      '@id': origin + '#author',
      name: 'Gary Chu',
      url: 'https://garyc.fyi/',
    }
    // All translations describe the same game. The play and help links are local to each edition.
    const game = {
      '@type': 'VideoGame',
      '@id': origin + '#game',
      name: 'Wall Go',
      alternateName: lang.translation.menu.title.split(' · ')[1],
      url: origin,
    }
    json.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': url + '#webpage',
      name: title,
      url,
      description,
      inLanguage: lang.code,
      isAccessibleForFree: true,
      image,
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: image,
        width: { '@type': 'QuantitativeValue', value: 1200, unitText: 'px' },
        height: { '@type': 'QuantitativeValue', value: 630, unitText: 'px' },
        caption: alt,
      },
      isPartOf: {
        '@type': 'WebSite',
        '@id': origin + '#site',
        name: 'Wall Go',
        url: origin,
        author,
      },
      ...(guide
        ? {
            headline: guide.heading,
            author,
            about: game,
            breadcrumb: {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, name: 'Wall Go', item: home },
                { '@type': 'ListItem', position: 2, name: lang.translation.rule.title, item: url },
              ],
            },
          }
        : {
            mainEntity: {
              ...game,
              creator: author,
              description,
              image,
              applicationCategory: 'GameApplication',
              genre: ['Board game', 'Strategy'],
              gamePlatform: 'Web browser',
              isAccessibleForFree: true,
              offers: { '@type': 'Offer', price: 0, url: home },
              softwareHelp: {
                '@type': 'WebPage',
                '@id': rulesUrl + '#webpage',
                url: rulesUrl,
                inLanguage: lang.code,
              },
              numberOfPlayers: { '@type': 'QuantitativeValue', minValue: 1, maxValue: 4 },
              playMode: ['https://schema.org/SinglePlayer', 'https://schema.org/MultiPlayer'],
              inLanguage: languages.map(({ code }) => code),
            },
          }),
    })
  }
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
