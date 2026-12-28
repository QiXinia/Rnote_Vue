import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { i18n, initializeI18n } from './i18n'
import { vTip } from './ui/tooltip/rn-tooltip'
import './styles/adwaita.css'
// Official upstream Rnote application icon. Imported as an asset so Vite emits
// a base-aware, content-hashed file on the web build and inlines a data: URI in
// the single-file CDN build (which has no public/ dir).
import rnoteIconUrl from './assets/rnote-logo.svg'

// A focused native control (checkbox, button, select trigger...) must keep its
// own Space activation. The canvas controller listens for Space on `window` to
// implement hold-to-pan and calls preventDefault(), which would otherwise
// swallow the control's native activation. Stop the event at the window before
// it reaches that listener (target-level keydown handlers have already run).
window.addEventListener('keydown', (e) => {
  if (e.code !== 'Space') return
  const target = e.target
  if (
    target instanceof Element &&
    target.closest('button, a, [role="button"], [role="checkbox"], [role="switch"], [role="option"], [role="tab"], summary')
  ) {
    e.stopImmediatePropagation()
  }
})

// Set the favicon from the bundled asset (works with sub-path base and the
// inlined single-file CDN build).
const favicon = document.createElement('link')
favicon.rel = 'icon'
favicon.type = 'image/svg+xml'
favicon.href = rnoteIconUrl
document.head.appendChild(favicon)

async function mountApp() {
  try {
    await initializeI18n()
  } catch (err) {
    console.warn('Could not load the selected translation catalog; using English fallback.', err)
  }

  const app = createApp(App)
  app.use(createPinia())
  app.use(i18n)
  app.directive('tip', vTip)
  app.config.errorHandler = (err, _instance, info) => {
    // eslint-disable-next-line no-console
    console.error('Rnote Vue error:', err, info)
  }
  app.mount('#app')

  // Dev-only geometry helpers for automated browser tests (production builds
  // drive everything through the DOM / file choosers and do not need them.
  if (import.meta.env.DEV) {
    import('./compose/geometry').then((g) => {
      ;(window as any).G = g
    })
  }
}

void mountApp()
