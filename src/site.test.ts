import { expect, it } from 'vitest'
import { detectLanguage } from './site'

it.each([
  ['zh-CN', 'zh-Hans'],
  ['zh-SG', 'zh-Hans'],
  ['zh-Hans-HK', 'zh-Hans'],
  ['zh-HK', 'zh-Hant'],
  ['zh-TW', 'zh-Hant'],
  ['zh-MO', 'zh-Hant'],
  ['zh-Hant-CN', 'zh-Hant'],
  ['es-MX', 'es'],
  ['ko-KR', 'ko'],
  ['ja-JP', 'ja'],
  ['de-AT', 'en'],
])('resolves the preferred writing system for %s', (preference, expected) => {
  expect(detectLanguage([preference])).toBe(expected)
})
it('honors a manual choice before the browser settings', () => {
  expect(detectLanguage(['zh-Hant', 'zh-CN'])).toBe('zh-Hant')
  expect(detectLanguage(['en', 'zh-CN'])).toBe('en')
  expect(detectLanguage(['de', 'es-MX'])).toBe('es')
})
