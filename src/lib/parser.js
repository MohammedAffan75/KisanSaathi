// Rule-based understanding of what the farmer said. No network, no keys.
// An optional LLM could replace parseUtterance(); the dialog only needs its output shape.

import {
  CROPS, MANDIS, WHERE_STRONG, WHERE_WEAK, PRICE_TERMS, SYMPTOM_TERMS, DIAGNOSE_GENERIC,
  BLACK_TERMS, YELLOW_TERMS, HI_LATIN, KN_LATIN, EN_WORDS, YES_TOKENS, NO_TOKENS,
} from './lexicon.js'

export function normalize(text = '') {
  return String(text)
    .toLowerCase()
    .normalize('NFC')
    .replace(/[.,!?;:"“”'’()[\]{}\-–—_/\\|।॥]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

const ASCII = /^[a-z0-9 ]+$/
const compile = (arr) => arr.map((t) => (ASCII.test(t.toLowerCase()) ? t.toLowerCase() : normalize(t)))

const C = {
  whereStrong: compile(WHERE_STRONG),
  whereWeak: compile(WHERE_WEAK),
  price: compile(PRICE_TERMS),
  generic: compile(DIAGNOSE_GENERIC),
  black: compile(BLACK_TERMS),
  yellow: compile(YELLOW_TERMS),
  symptoms: Object.fromEntries(Object.entries(SYMPTOM_TERMS).map(([k, v]) => [k, compile(v)])),
  crops: Object.entries(CROPS).map(([id, c]) => ({ id, terms: compile(c.terms) })),
  mandis: Object.entries(MANDIS).map(([id, m]) => ({ id, terms: compile(m.terms) })),
  hi: new Set(HI_LATIN),
  kn: new Set(KN_LATIN),
  en: new Set(EN_WORDS),
  yes: new Set(YES_TOKENS.map(normalize)),
  no: new Set(NO_TOKENS.map(normalize)),
}

// Latin terms match at the start of a word; other scripts match as substrings.
// A Latin term written with a trailing space (e.g. "alu ") must also END a word.
function has(hay, term) {
  if (ASCII.test(term)) return (' ' + hay + ' ').includes(' ' + term)
  return hay.includes(term)
}
const hasAny = (hay, terms) => terms.some((t) => has(hay, t))

function lev(a, b) {
  const m = a.length
  const n = b.length
  if (!m) return n
  if (!n) return m
  let prev = Array.from({ length: n + 1 }, (_, j) => j)
  for (let i = 1; i <= m; i++) {
    const cur = [i]
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    prev = cur
  }
  return prev[n]
}

// Find a crop or market. Exact match first, then a close spelling (flagged fuzzy so the app confirms).
function findEntity(norm, table) {
  for (const e of table) {
    if (hasAny(norm, e.terms)) return { id: e.id, fuzzy: false }
  }
  const tokens = norm.split(' ').filter((t) => /^[a-z]{5,}$/.test(t))
  let best = null
  for (const tok of tokens) {
    for (const e of table) {
      for (const term of e.terms) {
        const t = term.trim()
        if (!/^[a-z]{5,}$/.test(t)) continue
        const d = lev(tok, t)
        const limit = t.length >= 8 ? 2 : 1
        if (d <= limit && (!best || d < best.d)) best = { id: e.id, fuzzy: true, d }
      }
    }
  }
  return best ? { id: best.id, fuzzy: true } : null
}

// Which language is this utterance in? Returns 'kn' | 'hi' | 'en' | null (null = unclear).
export function detectLang(text, norm = normalize(text)) {
  const knChars = (text.match(/[ಀ-೿]/g) || []).length
  const devChars = (text.match(/[ऀ-ॿ]/g) || []).length
  if (knChars || devChars) return knChars >= devChars ? 'kn' : 'hi'
  const tokens = norm.split(' ').filter(Boolean)
  let hi = 0
  let kn = 0
  let en = 0
  for (const t of tokens) {
    if (C.hi.has(t)) hi++
    if (C.kn.has(t)) kn++
    if (C.en.has(t)) en++
  }
  if (kn > 0 && kn >= hi && kn >= en) return 'kn'
  if (hi > en) return 'hi'
  if (en >= 2 && en > hi) return 'en'
  return null
}

export function detectIntent(norm) {
  if (hasAny(norm, C.whereStrong)) return 'where_to_sell'
  if (hasAny(norm, C.price)) return 'price'
  if (hasAny(norm, C.whereWeak)) return 'where_to_sell'
  return null
}

export function detectSymptoms(norm) {
  return Object.entries(C.symptoms)
    .filter(([, terms]) => hasAny(norm, terms))
    .map(([k]) => k)
}

export function parseUtterance(text = '') {
  const norm = normalize(text)
  const crop = findEntity(norm, C.crops)
  const place = findEntity(norm, C.mandis)
  const symptoms = detectSymptoms(norm)
  let intent = detectIntent(norm)
  if (!intent && (symptoms.length > 0 || hasAny(norm, C.generic))) intent = 'diagnose'
  return { text, norm, lang: detectLang(text, norm), intent, crop, place, symptoms }
}

// 'yes' | 'no' | null. Negation wins if both appear ("haan nahi").
export function yesNo(norm) {
  const tokens = norm.split(' ').filter(Boolean)
  if (tokens.some((t) => C.no.has(t))) return 'no'
  if (tokens.some((t) => C.yes.has(t))) return 'yes'
  return null
}

// 'black' | 'yellow' | null. Used when the farmer describes the leaf spots.
export function colorOf(norm) {
  const black = hasAny(norm, C.black)
  const yellow = hasAny(norm, C.yellow)
  if (black && !yellow) return 'black'
  if (yellow && !black) return 'yellow'
  if (black && yellow) return 'black'
  return null
}
