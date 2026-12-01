import React from 'react'

// A tiny 14-day price trend. Drawn as plain SVG so it needs no chart library.
export default function Sparkline({ series, label }) {
  if (!series?.length) return null
  const w = 280
  const h = 64
  const pad = 6
  const min = Math.min(...series)
  const max = Math.max(...series)
  const span = Math.max(1, max - min)
  const pts = series.map((v, i) => {
    const x = pad + (i * (w - pad * 2)) / (series.length - 1)
    const y = h - pad - ((v - min) / span) * (h - pad * 2)
    return [x, y]
  })
  const last = pts[pts.length - 1]
  return (
    <svg className="spark" viewBox={`0 0 ${w} ${h}`} role="img" aria-label={label}>
      <polyline points={pts.map((p) => p.join(',')).join(' ')} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={last[0]} cy={last[1]} r="5" fill="currentColor" />
    </svg>
  )
}
