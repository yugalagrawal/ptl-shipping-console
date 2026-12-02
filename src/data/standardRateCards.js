import { RATE_CARDS_SEED } from './rateCards.js'

// Standard Base Freight rate cards (Rs per kg), region x region, in the same
// order as REGIONS in geoMaster.js (North 1-3, West 1-2, South 1-4, East 1-2,
// North East 1-2). Rows = origin, columns = destination.
//
// GENERAL is transcribed from Yugal's "Base Freight (Rs. per Kg)" sheet
// (2026-11-04) — the source of truth. Production's "General" card currently
// shows different numbers (its client was flagged "Wrong pricing"); this one
// follows the sheet. The "SALE BASIC RATE CARD (SX100)" card exists in
// production but its grid hasn't been supplied yet, so it is not listed.
// One list for the whole app: the standard rate cards managed in Client Pricing >
// Standard Rate Cards (data/rateCards.js). This is the shape the client pricing
// screens read: `grid` is the price matrix and `note` the description. Cards with
// their own regions (North East Special) also carry `zones` and `regions`.
export const RATE_CARDS = RATE_CARDS_SEED.map((c) => ({
  code: c.code,
  type: c.type,
  modes: c.modes,
  intraRate: c.intraRate,
  name: c.name,
  note: c.description,
  grid: c.matrix.map((row) => [...row]),
  ...(c.zones ? { zones: c.zones, regions: c.regions } : {}),
}))

// Final 13x13 grid for a client's rate-card pricing: the card's prices with the
// flat discount applied, then any hand-edited cells (keys "row|col") on top.
// Intra-city rate after the flat discount (a hand-edited value wins).
export function computeIntraRate(card, discount, edited) {
  if (edited !== undefined && edited !== '') return Number(edited)
  return Math.round((card.intraRate ?? 0) * (1 - (Number(discount) || 0) / 100) * 100) / 100
}

export function computeRateCardGrid(card, discount, edits) {
  const f = 1 - (Number(discount) || 0) / 100
  return card.grid.map((row, o) =>
    row.map((v, c) => {
      const e = edits?.[`${o}|${c}`]
      return e !== undefined && e !== '' ? Number(e) : Math.round(v * f * 100) / 100
    }),
  )
}
