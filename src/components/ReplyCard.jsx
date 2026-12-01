import React from 'react'
import Sparkline from './Sparkline.jsx'
import { cropName, mandiName } from '../lib/lexicon.js'
import { fmtDate, money } from '../lib/responses.js'

function PriceCard({ card, lang }) {
  const up = card.pct > 0.5
  const down = card.pct < -0.5
  return (
    <div className="card price-card">
      <div className="card-head">
        {cropName(card.cropId, lang)} · {mandiName(card.mandiId, lang)}
      </div>
      <div className="big-number">
        {money('en', card.modal)}
        <span className="unit"> / quintal</span>
      </div>
      <div className="muted">
        Usually {money('en', card.min)} – {money('en', card.max)}
      </div>
      <div className={`trend ${up ? 'up' : down ? 'down' : ''}`}>
        {up ? '▲' : down ? '▼' : '▬'} {Math.abs(Math.round(card.pct))}% vs a week ago
      </div>
      <Sparkline series={card.series} label="Price over the last 14 days" />
      <Badge card={card} />
    </div>
  )
}

function RankingCard({ card, lang }) {
  const best = Math.max(...card.rows.map((r) => r.net))
  const worst = Math.min(...card.rows.map((r) => r.net))
  const span = Math.max(1, best - worst)
  return (
    <div className="card">
      <div className="card-head">
        {cropName(card.cropId, lang)} · from {mandiName(card.homeId, 'en')}
      </div>
      <ul className="rank-list">
        {card.rows.map((r, i) => (
          <li key={r.mandi} className={i === 0 ? 'best' : ''}>
            <div className="rank-top">
              <strong>{mandiName(r.mandi, lang)}</strong>
              {i === 0 && <span className="pill">Best</span>}
              <span className="net">{money('en', r.net)}</span>
            </div>
            <div className="bar" aria-hidden="true">
              <span style={{ width: `${40 + (60 * (r.net - worst)) / span}%` }} />
            </div>
            <div className="muted small">
              Market {money('en', r.modal)} − transport {money('en', r.transport)} ({r.km} km)
            </div>
          </li>
        ))}
      </ul>
      <p className="muted small">
        Transport estimated at {money('en', card.costPerQuintalKm)} per quintal per km. Change it in Settings.
      </p>
      <Badge card={card} />
    </div>
  )
}

function AdviceCard({ card }) {
  return (
    <div className="card advice-card">
      <div className="card-head">Guidance, not a diagnosis</div>
      <p className="small">
        Likely causes only. Confirm any spray, dose or fertiliser with your agriculture officer or KVK.
      </p>
      {card.kvk && (
        <p className="callout">
          Kisan Call Centre: <a href="tel:18001801551">1800 180 1551</a>
        </p>
      )}
    </div>
  )
}

function Badge({ card }) {
  return (
    <div className={`badge ${card.sample ? 'sample' : 'live'}`}>
      {card.sample ? 'SAMPLE DATA' : 'LIVE DATA'} · as of {fmtDate('en', card.asOf)}
    </div>
  )
}

export default function ReplyCard({ reply, onChoose, onRepeat, isLatest }) {
  const { card, choices, text, lang } = reply
  return (
    <section className={`reply ${isLatest ? 'latest' : ''}`} aria-live={isLatest ? 'polite' : 'off'}>
      <p className="reply-text" lang={lang}>{text}</p>
      {card?.type === 'price' && <PriceCard card={card} lang={lang} />}
      {card?.type === 'ranking' && <RankingCard card={card} lang={lang} />}
      {card?.type === 'advice' && <AdviceCard card={card} />}
      {isLatest && choices?.length > 0 && (
        <div className="choices" role="group" aria-label="Quick answers">
          {choices.map((c) => (
            <button key={c.label} type="button" className="choice" onClick={() => onChoose(c.text)}>
              {c.label}
            </button>
          ))}
        </div>
      )}
      {isLatest && (
        <button type="button" className="link-btn" onClick={onRepeat}>
          🔁 Repeat
        </button>
      )}
    </section>
  )
}
