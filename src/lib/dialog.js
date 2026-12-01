// The conversation brain: a small state machine, pure and testable.
//
//   handleUtterance(state, text, settings, meta) -> { state, reply, log }
//
// Whatever produced `text` (browser speech, the Wispr Flow API, the Wispr Flow app typing
// into the box, a tapped button) goes through the same path. That keeps the voice
// engines swappable and the logic testable without a microphone.

import { parseUtterance, yesNo, colorOf } from './parser.js'
import { latest, weekChange, rank } from './mandi.js'
import { DATA_AS_OF, DATA_IS_SAMPLE, DEFAULT_COST_PER_QUINTAL_KM } from './mandiData.js'
import { cropName, mandiName, CROPS } from './lexicon.js'
import { T, LABELS, fmtDate } from './responses.js'

export const initialDialog = () => ({ phase: 'idle', pending: null, fails: 0, tries: 0, lang: null })

// Phases where the app has asked a question and is waiting for the farmer's answer.
const WAITING = new Set(['confirm', 'ask_crop', 'ask_intent', 'ask_color', 'ask_rain'])

const CONFIDENCE_OK = 0.8

function finish(state, reply, log) {
  return { state, reply: { ...reply, expectsAnswer: WAITING.has(state.phase) }, log }
}

function yesNoChoices(lang) {
  return [
    { label: LABELS.yes[lang], text: LABELS.yes[lang] },
    { label: LABELS.no[lang], text: LABELS.no[lang] },
  ]
}

function cropChoices(lang) {
  return Object.keys(CROPS).map((id) => ({ label: cropName(id, lang), text: cropName(id, lang) }))
}

function mainChoices(lang) {
  return ['price', 'sell', 'leaf'].map((k) => ({ label: LABELS[k].label[lang], text: LABELS[k].text[lang] }))
}

// ---- the three exits of the "noise" path ---------------------------------------------

function noise(s, log) {
  const fails = s.fails + 1
  const next = { ...s, phase: 'idle', pending: null, tries: 0, fails }
  if (fails >= 2) {
    return finish(next, { lang: s.lang, text: T[s.lang].help(), card: { type: 'help' }, choices: mainChoices(s.lang) }, { ...log, outcome: 'help' })
  }
  return finish(next, { lang: s.lang, text: T[s.lang].retryNoise(), card: { type: 'retry' } }, { ...log, outcome: 'retry' })
}

// ---- executing a confirmed request ----------------------------------------------------

function execute(s, pending, settings, log) {
  const lang = s.lang
  const idle = { ...s, phase: 'idle', pending: null, tries: 0, fails: 0 }
  const cn = cropName(pending.crop, lang)

  if (pending.intent === 'price') {
    const market = pending.place || settings.home
    const data = latest(pending.crop, market)
    if (!data) return finish(idle, { lang, text: T[lang].noData() }, { ...log, outcome: 'no_data' })
    const pct = weekChange(pending.crop, market)
    const text = T[lang].price({
      cn, mn: mandiName(market, lang), modal: data.modal, min: data.min, max: data.max, pct,
      date: fmtDate(lang, DATA_AS_OF), sample: DATA_IS_SAMPLE,
    })
    return finish(
      idle,
      {
        lang, text,
        card: { type: 'price', cropId: pending.crop, mandiId: market, modal: data.modal, min: data.min, max: data.max, pct, series: data.series, asOf: DATA_AS_OF, sample: DATA_IS_SAMPLE },
      },
      { ...log, outcome: 'price', market },
    )
  }

  // where_to_sell
  const home = pending.place || settings.home
  const rows = rank(pending.crop, home, { costPerQuintalKm: settings.costPerQuintalKm ?? DEFAULT_COST_PER_QUINTAL_KM })
  if (!rows.length) return finish(idle, { lang, text: T[lang].noData() }, { ...log, outcome: 'no_data' })
  const best = rows[0]
  const homeRow = rows.find((r) => r.mandi === home) || rows[0]
  const text = T[lang].sell({
    cn, best, bestName: mandiName(best.mandi, lang), homeName: mandiName(home, lang), homeNet: homeRow.net,
    date: fmtDate(lang, DATA_AS_OF), sample: DATA_IS_SAMPLE,
  })
  return finish(
    idle,
    { lang, text, card: { type: 'ranking', cropId: pending.crop, homeId: home, rows, asOf: DATA_AS_OF, sample: DATA_IS_SAMPLE, costPerQuintalKm: settings.costPerQuintalKm ?? DEFAULT_COST_PER_QUINTAL_KM } },
    { ...log, outcome: 'where_to_sell', home, best: best.mandi },
  )
}

function adviceReply(s, key, log) {
  const lang = s.lang
  const idle = { ...s, phase: 'idle', pending: null, tries: 0, fails: 0 }
  return finish(idle, { lang, text: T[lang].advice(key), card: { type: 'advice', key, kvk: key === 'late_blight' } }, { ...log, outcome: `advice:${key}` })
}

// ---- moving a half-filled request forward ----------------------------------------------

function advance(s, pending, settings, meta, log) {
  const lang = s.lang
  if (!pending.crop) {
    return finish({ ...s, phase: 'ask_crop', pending, tries: 0 }, { lang, text: T[lang].askCrop(), choices: cropChoices(lang) }, { ...log, outcome: 'ask_crop' })
  }

  if (pending.intent === 'diagnose') {
    if (pending.crop !== 'tomato') {
      return finish({ ...s, phase: 'idle', pending: null }, { lang, text: T[lang].diagnoseOnlyTomato(), card: { type: 'advice', key: 'unknown', kvk: true } }, { ...log, outcome: 'diagnose_unsupported' })
    }
    return finish(
      { ...s, phase: 'ask_color', pending, tries: 0 },
      { lang, text: T[lang].askColor(), choices: [{ label: LABELS.black.label[lang], text: LABELS.black.text[lang] }, { label: LABELS.yellow.label[lang], text: LABELS.yellow.text[lang] }] },
      { ...log, outcome: 'ask_color' },
    )
  }

  // price / where_to_sell: read back what we understood when it matters.
  const lowConfidence = (meta.confidence ?? 1) < CONFIDENCE_OK
  const needConfirm = settings.confirm || pending.fuzzy || lowConfidence || pending.lowConf
  if (needConfirm) {
    const place = pending.place || settings.home
    const text = T[lang].confirm({ intent: pending.intent, cn: cropName(pending.crop, lang), mn: mandiName(place, lang) })
    return finish(
      { ...s, phase: 'confirm', pending: { ...pending, lowConf: lowConfidence || pending.lowConf }, tries: 0 },
      { lang, text, card: { type: 'confirm' }, choices: yesNoChoices(lang) },
      { ...log, outcome: 'confirm', reason: settings.confirm ? 'setting' : pending.fuzzy ? 'fuzzy' : 'low_confidence' },
    )
  }
  return execute(s, pending, settings, log)
}

function startRequest(s, p, settings, meta, log) {
  const lowConf = (meta.confidence ?? 1) < CONFIDENCE_OK
  if (!p.intent) {
    if (p.crop) {
      const pending = { intent: null, crop: p.crop.id, place: p.place?.id || null, fuzzy: p.crop.fuzzy || !!p.place?.fuzzy, lowConf }
      return finish(
        { ...s, phase: 'ask_intent', pending, tries: 0 },
        { lang: s.lang, text: T[s.lang].askIntent(cropName(p.crop.id, s.lang)), choices: [{ label: LABELS.price.label[s.lang], text: LABELS.price.text[s.lang] }, { label: LABELS.sell.label[s.lang], text: LABELS.sell.text[s.lang] }] },
        { ...log, outcome: 'ask_intent' },
      )
    }
    return noise(s, log)
  }
  const pending = {
    intent: p.intent,
    crop: p.crop?.id || null,
    place: p.place?.id || null,
    fuzzy: !!(p.crop?.fuzzy || p.place?.fuzzy),
    lowConf,
  }
  return advance({ ...s, fails: 0 }, pending, settings, meta, log)
}

// ---- entry point ---------------------------------------------------------------------

export function handleUtterance(state, text, settings, meta = {}) {
  const p = parseUtterance(text)
  const lang = p.lang || state.lang || settings.lang || 'hi'
  const s = { ...state, lang }
  const log = {
    phase: state.phase,
    lang,
    confidence: meta.confidence ?? null,
    parsed: {
      intent: p.intent,
      crop: p.crop,
      place: p.place,
      symptoms: p.symptoms,
      yesNo: yesNo(p.norm),
    },
  }

  switch (state.phase) {
    case 'confirm': {
      const yn = yesNo(p.norm)
      if (yn === 'yes') return execute(s, state.pending, settings, log)
      if (yn === 'no') {
        return finish({ ...s, phase: 'idle', pending: null, tries: 0 }, { lang, text: T[lang].afterNo(), card: { type: 'retry' } }, { ...log, outcome: 'rejected' })
      }
      if (p.intent || p.crop) return startRequest(s, p, settings, meta, log)
      if (s.tries >= 1) return noise(s, log)
      return finish(
        { ...s, tries: s.tries + 1 },
        { lang, text: T[lang].reconfirm(), card: { type: 'confirm' }, choices: yesNoChoices(lang) },
        { ...log, outcome: 'reconfirm' },
      )
    }

    case 'ask_crop': {
      if (p.crop) {
        const pending = { ...state.pending, crop: p.crop.id, fuzzy: state.pending.fuzzy || p.crop.fuzzy }
        return advance({ ...s, fails: 0 }, pending, settings, meta, log)
      }
      if (p.intent) return startRequest(s, p, settings, meta, log)
      if (s.tries >= 1) return noise(s, log)
      return finish({ ...s, tries: s.tries + 1 }, { lang, text: T[lang].askCrop(), choices: cropChoices(lang) }, { ...log, outcome: 'ask_crop_again' })
    }

    case 'ask_intent': {
      if (p.intent) {
        const pending = { ...state.pending, intent: p.intent, place: state.pending.place || p.place?.id || null }
        return advance({ ...s, fails: 0 }, pending, settings, meta, log)
      }
      if (p.crop) return startRequest(s, p, settings, meta, log)
      if (s.tries >= 1) return noise(s, log)
      return finish(
        { ...s, tries: s.tries + 1 },
        { lang, text: T[lang].askIntent(cropName(state.pending.crop, lang)), choices: [{ label: LABELS.price.label[lang], text: LABELS.price.text[lang] }, { label: LABELS.sell.label[lang], text: LABELS.sell.text[lang] }] },
        { ...log, outcome: 'ask_intent_again' },
      )
    }

    case 'ask_color': {
      const color = colorOf(p.norm)
      if (color === 'yellow') return adviceReply(s, 'yellowing', log)
      if (color === 'black') {
        return finish(
          { ...s, phase: 'ask_rain', tries: 0 },
          { lang, text: T[lang].askRain(), choices: yesNoChoices(lang) },
          { ...log, outcome: 'ask_rain' },
        )
      }
      if (p.intent && p.intent !== 'diagnose') return startRequest(s, p, settings, meta, log)
      if (s.tries >= 1) {
        return finish({ ...s, phase: 'idle', pending: null, tries: 0 }, { lang, text: T[lang].adviceUnknown(), card: { type: 'advice', key: 'unknown', kvk: true } }, { ...log, outcome: 'advice:unknown' })
      }
      return finish({ ...s, tries: s.tries + 1 }, { lang, text: T[lang].askColor(), choices: [{ label: LABELS.black.label[lang], text: LABELS.black.text[lang] }, { label: LABELS.yellow.label[lang], text: LABELS.yellow.text[lang] }] }, { ...log, outcome: 'ask_color_again' })
    }

    case 'ask_rain': {
      const yn = yesNo(p.norm)
      if (yn === 'yes') return adviceReply(s, 'late_blight', log)
      if (yn === 'no') return adviceReply(s, 'early_blight', log)
      if (s.tries >= 1) return adviceReply(s, 'early_blight', log)
      return finish({ ...s, tries: s.tries + 1 }, { lang, text: T[lang].askRain(), choices: yesNoChoices(lang) }, { ...log, outcome: 'ask_rain_again' })
    }

    default:
      return startRequest(s, p, settings, meta, log)
  }
}
