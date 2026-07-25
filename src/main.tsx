import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { LanguageProvider } from '@/i18n/LanguageContext'
import { scrollTopOnLoad } from '@/lib/scrollTopOnLoad'
import './index.css'

scrollTopOnLoad()

const container = document.getElementById('root')
if (container) {
  createRoot(container).render(
    <StrictMode>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </StrictMode>,
  )
}
