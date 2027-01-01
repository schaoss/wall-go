import './assets/theme.css'
import './assets/welcome.css'
import './assets/guide.css'
import { isGuide, language, rulesAction } from './i18n'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './assets/index.css'
import App from './App.tsx'
import { GuideTools } from './components/ui/LanguageThemeSwitcher'
import { initMeasurement } from './lib/measurement'

initMeasurement()
const root = createRoot(document.getElementById('root')!)
// In production only the tools mount on the pre-rendered guide.
if (import.meta.env.DEV && isGuide) {
  import('./components/RulesPage').then(({ default: RulesPage }) =>
    root.render(<RulesPage language={language} tools={<GuideTools />} />),
  )
} else {
  if (rulesAction) {
    history.replaceState(history.state, '', location.pathname + location.search)
  }
  if (rulesAction === 'setup') {
    window.addEventListener(
      'wallgo-ready',
      () => {
        document.querySelector<HTMLButtonElement>('[data-start="setup"]')?.click()
      },
      { once: true },
    )
  }
  root.render(
    <StrictMode>
      <App startLesson={rulesAction === 'tutorial'} />
    </StrictMode>,
  )
}
