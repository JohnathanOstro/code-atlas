import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/heebo/wght.css'
import '@fontsource-variable/noto-sans-arabic/wght.css'
import '@fontsource-variable/jetbrains-mono/wght.css'
import './index.css'
import i18n from '@/i18n'
import { initApp } from '@/db/init'
import App from './App'

const root = createRoot(document.getElementById('root')!)

initApp()
  .then(() => root.render(<StrictMode><App /></StrictMode>))
  .catch((err: unknown) => {
    root.render(
      <div role="alert" style={{ padding: 32, maxWidth: 640, margin: '0 auto' }}>
        <h1>{i18n.t('startup.failedTitle')}</h1>
        <p className="muted" style={{ marginTop: 8 }}>{i18n.t('startup.failedBody')}</p>
        <pre className="code-block code" style={{ marginTop: 16 }}>{String(err instanceof Error ? err.message : err)}</pre>
      </div>,
    )
  })
