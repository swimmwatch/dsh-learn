import { useState, useSyncExternalStore } from 'react'

import type { LocaleService, Translate } from './host-types.ts'

const panelStyle = {
  padding: '16px',
  color: 'var(--dsw-alias-label-primary)',
  background: 'var(--dsw-alias-bg-base)',
  height: '100%',
  boxSizing: 'border-box',
} as const

const headingStyle = {
  margin: '0 0 8px',
  fontSize: '14px',
  fontWeight: 600,
  color: 'var(--dsw-alias-label-primary)',
} as const

const bodyStyle = {
  margin: 0,
  fontSize: '13px',
  color: 'var(--dsw-alias-label-secondary)',
} as const

/**
 * Build the panel component bound to the plugin's locale service.
 * @param locale - Client locale service.
 * @param t - translator of the DSH Learn namespace.
 * @returns the React component Better Sidebar renders.
 */
export function createPanel(locale: LocaleService, t: Translate, run: () => Promise<unknown>): () => React.JSX.Element {
  const subscribe = (listener: () => void): (() => void) => locale.subscribe(listener)
  const snapshot = (): unknown => locale.getSnapshot()
  return function Panel() {
    const [result, setResult] = useState('')
    // Re-render when the active language changes.
    useSyncExternalStore(subscribe, snapshot)
    return (
      <section style={panelStyle} data-dsh-learn-panel="">
        <h2 style={headingStyle}>{t('panelTitle')}</h2>
        <p style={bodyStyle}>{t('panelBody')}</p>
        <button type="button" onClick={() => void run().then(
          value => setResult(JSON.stringify(value)), error => setResult(String(error)),
        )}>Run RPC spike</button>
        <output data-learn-spike-result>{result}</output>
      </section>
    )
  }
}
