// The article and controls are rendered in the build step. Keep this entry
// independent of React, the game engine and the other five locale bundles.
import { readPreference, writePreference } from './lib/preferences'
import { initMeasurement } from './lib/measurement'
import { crossfade } from './lib/crossfade'

initMeasurement()
const tools = document.getElementById('guide-tools')!
const root = document.documentElement
const template = tools.querySelector('template')!
template.replaceWith(template.content)
const picker = tools.querySelector<HTMLButtonElement>('[data-start=picker]')!
const theme = tools.querySelector<HTMLButtonElement>('[data-start=theme]')!
const dialog = tools.querySelector('dialog')!
const options = [...dialog.querySelectorAll<HTMLButtonElement>('[data-style]')]

function paint() {
  theme.setAttribute('aria-pressed', String(root.classList.contains('dark')))
  const style = root.dataset.theme || 'classic'
  for (const option of options)
    option.setAttribute('aria-pressed', String(option.dataset.style === style))
  const paper = getComputedStyle(root).getPropertyValue('--paper').trim()
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', paper)
}

picker.onclick = () => dialog.showModal()
dialog.querySelector('button')!.onclick = () => dialog.close()
for (const option of options)
  option.onclick = () => {
    dialog.close()
    if (option.getAttribute('aria-pressed') === 'true') return
    crossfade(() => {
      root.dataset.theme = option.dataset.style!
      writePreference('wallgo.boardStyle', option.dataset.style!)
      paint()
    })
  }
theme.onclick = () =>
  crossfade(() => {
    writePreference('theme', root.classList.toggle('dark') ? 'dark' : 'light')
    paint()
  })
paint()
window.addEventListener('pageshow', (event) => {
  if (!event.persisted) return
  const dark = readPreference('theme')
  if (dark) root.classList.toggle('dark', dark === 'dark')
  const style = readPreference('wallgo.boardStyle')
  if (style && options.some((option) => option.dataset.style === style)) root.dataset.theme = style
  paint()
})

// Upgrade the native no-script menu without losing an early tap.
const details = tools.querySelector('details')!
const trigger = document.createElement('button')
const summary = details.querySelector('summary')!
trigger.className = 'tool'
trigger.title = summary.title
trigger.setAttribute('aria-label', summary.title)
trigger.dataset.start = 'language'
trigger.append(...summary.childNodes)
const menu = details.querySelector('nav')!
const holder = document.createElement('div')
holder.className = 'relative'
const wasOpen = details.open
holder.append(trigger, menu)
details.replaceWith(holder)
function expand(open: boolean) {
  trigger.setAttribute('aria-expanded', String(open))
  menu.hidden = !open
}
expand(wasOpen)
trigger.onclick = () => expand(menu.hidden)
holder.onkeydown = (e) => {
  if (e.key === 'Escape' && !menu.hidden) {
    expand(false)
    trigger.focus()
  }
}
for (const name of ['pointerdown', 'focusin'])
  document.addEventListener(name, (event) => {
    if (!menu.hidden && !holder.contains(event.target as Node)) expand(false)
  })
for (const link of menu.querySelectorAll('a'))
  link.onclick = (event) => {
    if (!event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey)
      writePreference('i18nextLng', link.lang)
  }
