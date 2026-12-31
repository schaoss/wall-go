import './i18n'
import { createRoot } from 'react-dom/client'
import { GuideTools } from './components/ui/LanguageThemeSwitcher'

createRoot(document.getElementById('guide-tools')!).render(<GuideTools />)
