import React from 'react'

// What the app understood on each turn. Useful for judges and for debugging noisy speech.
export default function DebugPanel({ entries }) {
  return (
    <details className="debug">
      <summary>What the app understood ({entries.length})</summary>
      {entries.length === 0 && <p className="hint">Nothing yet. Say something.</p>}
      {entries.map((e, i) => (
        <pre key={i}>{JSON.stringify(e, null, 2)}</pre>
      ))}
    </details>
  )
}
