// Inlined into the static shell. Native links work without this script.
;(() => {
  const root = document.documentElement
  const pending = document.getElementById('startup')
  let intent
  let failed = false

  function early(event) {
    const button = event.target.closest('button[data-start]')
    if (!button || failed) return
    intent = button.dataset.start
    pending.hidden = false
  }

  function fail() {
    failed = true
    pending.hidden = false
    pending.querySelector('span').hidden = true
    pending.querySelector('a').hidden = false
  }

  function error(event) {
    if (event.target?.matches?.('script[type="module"]')) fail()
  }

  document.addEventListener('click', early)
  window.addEventListener('error', error, true)
  const timeout = setTimeout(fail, 15000)
  window.addEventListener(
    'wallgo-ready',
    () => {
      clearTimeout(timeout)
      document.removeEventListener('click', early)
      window.removeEventListener('error', error, true)
      pending.remove()
      root.removeAttribute('data-loading')
      if (intent && !failed)
        queueMicrotask(() => document.querySelector('button[data-start="' + intent + '"]')?.click())
    },
    { once: true },
  )
})()
