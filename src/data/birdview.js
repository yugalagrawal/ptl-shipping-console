// Birdview — numbers behind the Business and Operations dashboards.
// Business reads the same sample ledger as the Finance Dashboard (data/financeDashboard.js), so profit here
// always matches the Level 1 / 2 / 3 cost ladder in the Costing Module. Demo values, not a backend.
//
// Profit maths (same as the Costing Module):
//   Net revenue  = Gross billed − Deductions (short-pay, claims)
//   Level 1 cost = First mile (PRS) + Mid mile (manifest) + Last mile (DRS)
//   Level 2 cost = Sortation + Storage (hub)
//   Level 3 cost = non-warehouse overhead
//   Profit       = Net revenue − Level 1 − Level 2 − Level 3
import { RECORDS, MONTHS, CLIENTS, agg, pct } from './financeDashboard.js'

export { MONTHS, CLIENTS, pct }
export { MODES, REGIONS, HUBS, LANES, fmtMoney } from './financeDashboard.js'

// What a client is billed for. Every line is part of the docket's revenue (it can grow during the trip).
export const REV_LINES = [
  { key: 'freight', label: 'Base freight', note: 'Weight × lane rate' },
  { key: 'fuel', label: 'Fuel surcharge', note: 'Moves with diesel', extra: true, share: 0.065 },
  { key: 'handling', label: 'Handling and docket charges', note: 'Per docket and per box', extra: true, share: 0.035 },
  { key: 'oda', label: 'ODA / remote area', note: 'Out-of-delivery-area pincodes', extra: true, share: 0.025 },
  { key: 'risk', label: 'Risk cover (insurance)', note: '% of invoice value', extra: true, share: 0.02 },
  { key: 'cod', label: 'COD handling fee', note: 'Collected on delivery', extra: true, share: 0.015 },
  { key: 'detention', label: 'Detention and consignor delay', note: 'Added during the trip', extra: true, share: 0.02 },
]
const EXTRAS = REV_LINES.filter((l) => l.extra)

// Cost lines, in the order the Costing Module builds them.
export const COST_LINES = [
  { key: 'prs', label: 'First mile', sub: 'Pickup run sheets (PRS)', level: 1 },
  { key: 'man', label: 'Mid mile', sub: 'Manifests and trips', level: 1 },
  { key: 'drs', label: 'Last mile', sub: 'Delivery run sheets (DRS)', level: 1 },
  { key: 'sort', label: 'Sortation', sub: 'By weight, at both hubs', level: 2 },
  { key: 'stor', label: 'Storage', sub: 'Kg-hours beyond sortation hours', level: 2 },
  { key: 'l3', label: 'Overheads', sub: 'Non-warehouse cost', level: 3 },
]

// Different clients buy different extras (a pharma client pays more risk cover, a retailer more COD fee).
const clientIdx = Object.fromEntries(CLIENTS.map((c, i) => [c.id, i]))
const mult = (client, k) => 0.55 + (((clientIdx[client] ?? 0) * 7 + k * 5) % 11) / 10

export const LEDGER = RECORDS.map((r) => {
  const out = { ...r }
  let extras = 0
  EXTRAS.forEach((l, k) => { out[`rv_${l.key}`] = r.gross * l.share * mult(r.client, k); extras += out[`rv_${l.key}`] })
  out.rv_freight = r.gross - extras
  out.extras = extras
  return out
})

export function aggB(rows) {
  const a = agg(rows)
  REV_LINES.forEach((l) => { a[`rv_${l.key}`] = rows.reduce((s, r) => s + r[`rv_${l.key}`], 0) })
  a.extras = rows.reduce((s, r) => s + r.extras, 0)
  a.profit = a.m3
  return a
}

export function groupAgg(rows, keyFn) {
  const m = new Map()
  rows.forEach((r) => { const k = keyFn(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r) })
  return [...m.entries()].map(([key, rs]) => ({ key, ...aggB(rs) }))
}

// Period: how many of the six months, ending at the latest one.
export const PERIODS = [
  { key: 'm1', label: 'Last month (Oct 26)', n: 1 },
  { key: 'm3', label: 'Last 3 months', n: 3 },
  { key: 'm6', label: 'Last 6 months', n: 6 },
]
export function periodRows(rows, period) {
  const n = PERIODS.find((p) => p.key === period).n
  const last = MONTHS.length - 1
  return {
    cur: rows.filter((r) => r.mi > last - n),
    prev: n < MONTHS.length ? rows.filter((r) => r.mi > last - 2 * n && r.mi <= last - n) : null,
  }
}
