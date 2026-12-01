import React from 'react'
import { MANDIS } from '../lib/lexicon.js'

const LANG_CHIPS = [
  { id: 'hi', label: 'हिन्दी' },
  { id: 'kn', label: 'ಕನ್ನಡ' },
  { id: 'en', label: 'English' },
]

export default function Settings({ settings, onChange, health, sttOk }) {
  const set = (patch) => onChange({ ...settings, ...patch })
  return (
    <details className="settings">
      <summary>Settings</summary>

      <div className="field">
        <span className="label">Speaking language</span>
        <div className="chips" role="radiogroup" aria-label="Speaking language">
          {LANG_CHIPS.map((c) => (
            <button
              key={c.id}
              type="button"
              role="radio"
              aria-checked={settings.lang === c.id}
              className={`chip ${settings.lang === c.id ? 'on' : ''}`}
              onClick={() => set({ lang: c.id })}
            >
              {c.label}
            </button>
          ))}
        </div>
        <p className="hint">
          The browser engine listens in one language at a time. Replies follow the language you actually speak.
        </p>
      </div>

      <div className="field">
        <label className="label" htmlFor="engine">Voice engine</label>
        <select id="engine" value={settings.engine} onChange={(e) => set({ engine: e.target.value })}>
          <option value="browser" disabled={!sttOk}>
            Browser voice (free, no key){sttOk ? '' : ' - not supported in this browser'}
          </option>
          <option value="wispr" disabled={!health.wispr}>
            Wispr Flow API{health.wispr ? ' (connected)' : ' - add WISPR_API_KEY to enable'}
          </option>
        </select>
        <p className="hint">
          Using the Wispr Flow app instead? Just dictate into the text box below the mic. It works with any voice engine.
        </p>
      </div>

      <div className="field">
        <label className="label" htmlFor="home">My nearest market</label>
        <select id="home" value={settings.home} onChange={(e) => set({ home: e.target.value })}>
          {Object.entries(MANDIS).map(([id, m]) => (
            <option key={id} value={id}>{m.name.en}</option>
          ))}
        </select>
      </div>

      <div className="field">
        <label className="label" htmlFor="cost">Transport cost (₹ per quintal per km)</label>
        <input
          id="cost"
          type="number"
          min="0"
          step="0.1"
          value={settings.costPerQuintalKm}
          onChange={(e) => set({ costPerQuintalKm: Math.max(0, Number(e.target.value) || 0) })}
        />
      </div>

      <label className="toggle">
        <input type="checkbox" checked={settings.confirm} onChange={(e) => set({ confirm: e.target.checked })} />
        Always read back what I said before answering
      </label>
      <label className="toggle">
        <input type="checkbox" checked={settings.speak} onChange={(e) => set({ speak: e.target.checked })} />
        Speak the answers aloud
      </label>
      <label className="toggle">
        <input type="checkbox" checked={settings.handsFree} onChange={(e) => set({ handsFree: e.target.checked })} />
        Hands-free: listen again automatically after a question
      </label>
      <label className="toggle">
        <input type="checkbox" checked={settings.autoSend} onChange={(e) => set({ autoSend: e.target.checked })} />
        Auto-send when Wispr Flow dictates into the text box
      </label>
    </details>
  )
}
