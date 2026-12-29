import { createApp } from 'vue'
import './styles/tokens.css'
import './styles/base.css'
import App from './App.vue'
import './styles/notion-theme.css'
import './styles/macos-theme.css'
import './styles/aero-theme.css'
import './styles/motion.css'

createApp(App).mount('#app')

// PWA: register the service worker for the production build only
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* offline caching is best-effort */
    })
  })
}
