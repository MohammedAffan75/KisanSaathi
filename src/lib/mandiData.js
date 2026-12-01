// Sample mandi prices (Rs per quintal, modal price), last 14 days, oldest first.
//
// IMPORTANT: this is SAMPLE data so the repo runs offline with no keys. The shape
// is deliberately simple so it can be replaced by live data (for example the
// government Agmarknet feed on data.gov.in) without touching the dialog logic.

export const DATA_AS_OF = '2026-11-28'
export const DATA_IS_SAMPLE = true
export const DAYS = 14

// walk(start, deltas) builds a price series from a start value and daily changes.
const walk = (start, deltas) =>
  deltas.reduce((acc, d) => {
    acc.push(acc[acc.length - 1] + d)
    return acc
  }, [start])

export const PRICES = {
  tomato: {
    kolar: walk(1400, [50, -70, 120, 60, 60, -40, 70, 50, 40, -20, 70, 40, 20]), // ends 1850
    chikkaballapur: walk(1350, [30, -50, 110, 40, 60, -40, 60, 50, 40, -20, 60, 10, 0]), // ends 1700
    bengaluru: walk(1550, [50, -80, 130, 70, 60, -40, 90, 70, 60, -20, 80, 60, 20]), // ends 2100
  },
  onion: {
    kolar: walk(2400, [-20, 40, 30, 50, -20, 40, 30, 50, -20, 40, 30, 30, 20]),
    chikkaballapur: walk(2350, [-10, 30, 40, 40, -20, 30, 40, 40, -10, 30, 30, 30, 20]),
    bengaluru: walk(2500, [-20, 40, 30, 60, -30, 50, 30, 50, -20, 40, 40, 30, 30]),
  },
  potato: {
    kolar: walk(1900, [10, 0, -10, 20, 10, 0, 10, -10, 10, 10, 0, 10, 0]),
    chikkaballapur: walk(1880, [10, 0, -10, 10, 10, 0, 10, -10, 10, 0, 0, 10, 0]),
    bengaluru: walk(1980, [10, 10, -10, 20, 10, 0, 10, -10, 10, 10, 10, 10, 0]),
  },
}

// Approximate road distances in km between the demo markets. Editable estimates.
export const DISTANCE_KM = {
  kolar: { kolar: 0, chikkaballapur: 48, bengaluru: 68 },
  chikkaballapur: { kolar: 48, chikkaballapur: 0, bengaluru: 58 },
  bengaluru: { kolar: 68, chikkaballapur: 58, bengaluru: 0 },
}

export const MANDI_IDS = ['kolar', 'chikkaballapur', 'bengaluru']
export const CROP_IDS = ['tomato', 'onion', 'potato']

// Rough tempo/transport cost in Rs per quintal per km. A planning estimate only.
export const DEFAULT_COST_PER_QUINTAL_KM = 1.5
