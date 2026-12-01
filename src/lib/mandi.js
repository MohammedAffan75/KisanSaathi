import {
  PRICES, DISTANCE_KM, DATA_AS_OF, DAYS, DEFAULT_COST_PER_QUINTAL_KM, MANDI_IDS,
} from './mandiData.js'

export function history(crop, mandi) {
  return PRICES[crop]?.[mandi] ?? null
}

// Today's modal price plus an approximate daily range (sample data has one price per day).
export function latest(crop, mandi) {
  const series = history(crop, mandi)
  if (!series) return null
  const modal = series[series.length - 1]
  return {
    modal,
    min: Math.round((modal * 0.88) / 10) * 10,
    max: Math.round((modal * 1.12) / 10) * 10,
    date: DATA_AS_OF,
    series,
  }
}

// Percent change versus 7 days ago.
export function weekChange(crop, mandi) {
  const series = history(crop, mandi)
  if (!series || series.length < DAYS) return 0
  const now = series[series.length - 1]
  const then = series[series.length - 8]
  return ((now - then) / then) * 100
}

// Compare markets for a farmer based at `home`: net price after a rough transport cost.
export function rank(crop, home, { costPerQuintalKm = DEFAULT_COST_PER_QUINTAL_KM } = {}) {
  const rows = MANDI_IDS.map((mandi) => {
    const series = history(crop, mandi)
    if (!series) return null
    const modal = series[series.length - 1]
    const km = DISTANCE_KM[home]?.[mandi] ?? 0
    const transport = Math.round(km * costPerQuintalKm)
    return { mandi, modal, km, transport, net: modal - transport }
  }).filter(Boolean)
  return rows.sort((a, b) => b.net - a.net)
}
