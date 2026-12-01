import React from 'react'

const LABEL = {
  idle: 'Tap and speak · बोलिए · ಮಾತನಾಡಿ',
  listening: 'Listening… tap to stop · सुन रहा हूँ · ಕೇಳುತ್ತಿದ್ದೇನೆ',
  thinking: 'Thinking… · सोच रहा हूँ · ಯೋಚಿಸುತ್ತಿದ್ದೇನೆ',
  speaking: 'Speaking… tap to interrupt · बोल रहा हूँ · ಹೇಳುತ್ತಿದ್ದೇನೆ',
}

export default function MicButton({ status, level = 0, onClick, compact = false }) {
  const active = status === 'listening'
  const ring = active ? 1 + Math.min(level * 6, 0.45) : 1
  return (
    <div className={`mic-wrap ${compact ? 'compact' : ''}`}>
      <button
        type="button"
        className={`mic ${status}`}
        onClick={onClick}
        aria-pressed={active}
        aria-label={LABEL[status] || LABEL.idle}
        disabled={status === 'thinking'}
      >
        <span className="mic-ring" style={{ transform: `scale(${ring})` }} aria-hidden="true" />
        <svg viewBox="0 0 24 24" width="64" height="64" aria-hidden="true" fill="currentColor">
          <path d="M12 14a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v5a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z" />
        </svg>
      </button>
      <p className="mic-label" aria-live="polite">{LABEL[status] || LABEL.idle}</p>
    </div>
  )
}
