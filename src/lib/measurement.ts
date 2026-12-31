import { readPreference, writePreference } from './preferences'
import { guideClick } from './analytics'

const id = 'G-LMY1430F3G'
const key = 'wallgo.analytics'
const live = location.origin === 'https://wallgo.garyc.fyi'
let active = false

// No Google script, cookies or event queue until consent. Keep the tag scoped
// to this host so withdrawing never touches another garyc.fyi project's data.
function apply(enabled: boolean) {
  if (!live) return
  const w = window as Window & { dataLayer?: unknown[]; 'ga-disable-G-LMY1430F3G'?: boolean }
  w['ga-disable-G-LMY1430F3G'] = !enabled
  document.documentElement.dataset.analytics = enabled ? 'on' : 'off'
  if (!enabled) {
    if (!active) return
    delete w.gtag
    try {
      for (const name of ['wallgo_ga', 'wallgo_ga_LMY1430F3G'])
        document.cookie = name + '=; Max-Age=0; Path=/; Secure'
    } catch {
      // A browser can block cookies independently of local storage.
    }
    return
  }
  const tag: (...args: unknown[]) => void = function () {
    // eslint-disable-next-line prefer-rest-params -- Google's queue requires an Arguments object.
    w.dataLayer?.push(arguments)
  }
  w.gtag = tag
  if (active) return
  active = true
  w.dataLayer ??= []
  tag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  })
  tag('js', new Date())
  tag('config', id, {
    cookie_domain: 'none',
    cookie_prefix: 'wallgo',
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    send_page_view: false,
  })
  tag('event', 'page_view', { language: document.documentElement.lang })
  const script = document.createElement('script')
  script.async = true
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id
  document.head.append(script)
}

export function initMeasurement() {
  document.documentElement.dataset.measurement = ''
  const sync = (choice = readPreference(key)) => {
    try {
      apply(choice === 'yes')
    } catch {
      // Privacy extensions may lock the global tag or prevent script insertion.
    }
  }
  sync()
  window.addEventListener('storage', (e) => {
    if (e.key === key || e.key === null) sync()
  })
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) sync()
  })
  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return
    const link = event.target.closest<HTMLAnchorElement>('a[data-guide-link]')
    if (link) guideClick(link)
    const button = event.target.closest<HTMLButtonElement>('button[data-privacy]')
    if (!button) return
    const dialog = document.querySelector<HTMLDialogElement>('#privacy')
    const choice = button.dataset.privacy
    if (choice === 'open') return dialog?.showModal()
    if (choice === 'yes' || choice === 'no') {
      writePreference(key, choice)
      sync(choice)
    }
    dialog?.close()
  })
}
