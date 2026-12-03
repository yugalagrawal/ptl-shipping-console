// A new pricing added to an ACTIVE client (Client Configuration > Pricing Settings).
// Goes through the same two stages as onboarding pricing — Sales Admin, then
// Finance Admin — and is added to the client only after both approve. In-memory only.
import { ACTIVE_CLIENTS_SEED, clientPricings } from './clients.js'
import { RATE_CARDS, computeRateCardGrid } from './standardRateCards.js'
import { REGIONS as GEO_REGIONS } from './geoMaster.js'

export const PRICING_CHANGE_STAGE = {
  SALES: 'sales_review',
  FINANCE: 'finance_review',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
}
export const PRICING_CHANGE_LABEL = {
  [PRICING_CHANGE_STAGE.SALES]: 'New Rate Card · Pending Sales Approval',
  [PRICING_CHANGE_STAGE.FINANCE]: 'New Rate Card · Pending Finance Approval',
  [PRICING_CHANGE_STAGE.APPROVED]: 'New Rate Card · Approved',
  [PRICING_CHANGE_STAGE.REJECTED]: 'New Rate Card · Correction Requested',
  [PRICING_CHANGE_STAGE.WITHDRAWN]: 'New Rate Card · Withdrawn',
}
export const PRICING_CHANGE_BADGE = {
  [PRICING_CHANGE_STAGE.SALES]: 'bg-violet-50 text-violet-700',
  [PRICING_CHANGE_STAGE.FINANCE]: 'bg-sky-50 text-sky-700',
  [PRICING_CHANGE_STAGE.APPROVED]: 'bg-emerald-50 text-emerald-700',
  [PRICING_CHANGE_STAGE.REJECTED]: 'bg-rose-50 text-rose-700',
  [PRICING_CHANGE_STAGE.WITHDRAWN]: 'bg-slate-100 text-slate-500',
}

export const PRICING_CHANGES = []
let seq = 1

// `pricing` is the same light summary onboarding stores per pricing, plus the grid for review:
// { name, modes, source, cardCode, discount, intraRate, intraByRegion, regionNames, grid, regions? }
export function addPricingChange({ clientId, clientName, pricing, raisedBy, raisedAt = 'Just now', stage = PRICING_CHANGE_STAGE.SALES, comment = '' }) {
  const row = { id: `pc-${seq++}`, clientId, clientName, pricing, raisedBy, raisedAt, stage, comment }
  PRICING_CHANGES.unshift(row)
  return row
}

export const submitPricingChange = (client, pricing, raisedBy) => addPricingChange({ clientId: client.id, clientName: client.name, pricing, raisedBy })

export const isOpenPricingStage = (st) => st === PRICING_CHANGE_STAGE.SALES || st === PRICING_CHANGE_STAGE.FINANCE
export const pendingPricingChanges = (clientId) => PRICING_CHANGES.filter((c) => c.clientId === clientId && isOpenPricingStage(c.stage))
export const pendingPricingChange = (clientId) => PRICING_CHANGES.find((c) => c.clientId === clientId && isOpenPricingStage(c.stage)) ?? null
export const lastPricingDecision = (clientId) => PRICING_CHANGES.find((c) => c.clientId === clientId && c.stage === PRICING_CHANGE_STAGE.REJECTED) ?? null

// Sales Admin passes it on to Finance Admin.
export function approvePricingAtSales(id) {
  const row = PRICING_CHANGES.find((c) => c.id === id)
  if (row?.stage === PRICING_CHANGE_STAGE.SALES) row.stage = PRICING_CHANGE_STAGE.FINANCE
  return row
}

// Finance Admin's approval — only now does the pricing become part of the client.
export function approvePricingAtFinance(id) {
  const row = PRICING_CHANGES.find((c) => c.id === id)
  if (!row || row.stage !== PRICING_CHANGE_STAGE.FINANCE) return null
  const client = ACTIVE_CLIENTS_SEED.find((c) => c.id === row.clientId)
  if (client) {
    const summary = row.pricing
    const current = clientPricings(client).map(({ ...p }) => p)
    client.pricingProfile = { ...(client.pricingProfile ?? {}), pricings: [...current, { ...summary, isDefault: false }] }
  }
  row.stage = PRICING_CHANGE_STAGE.APPROVED
  return row
}
export function rejectPricingChange(id, comment) {
  const row = PRICING_CHANGES.find((c) => c.id === id)
  if (row) {
    row.stage = PRICING_CHANGE_STAGE.REJECTED
    row.comment = comment
  }
  return row
}
export function withdrawPricingChange(id) {
  const row = PRICING_CHANGES.find((c) => c.id === id)
  if (row) row.stage = PRICING_CHANGE_STAGE.WITHDRAWN
  return row
}

// ── Examples ─────────────────────────────────────────────────────────────────
const REGION_NAMES = GEO_REGIONS.map((r) => r.name)
function rateCardPricing(code, name, modes, discount) {
  const card = RATE_CARDS.find((c) => c.code === code) ?? RATE_CARDS[0]
  return {
    name,
    modes,
    source: 'rate-card',
    cardCode: card.code,
    discount,
    intraRate: card.intraRate ?? null,
    intraByRegion: {},
    regionNames: REGION_NAMES,
    grid: computeRateCardGrid(card, discount, {}),
  }
}
addPricingChange({
  clientId: 'nykaa', clientName: 'Nykaa', raisedBy: 'Sonal Kapoor', raisedAt: '1 hour ago',
  pricing: rateCardPricing('LBA001', 'Nykaa Air Express', ['Air'], 5),
})
addPricingChange({
  clientId: 'oriflame', clientName: 'Oriflame', raisedBy: 'Sonal Kapoor', raisedAt: '3 hours ago', stage: PRICING_CHANGE_STAGE.FINANCE,
  pricing: rateCardPricing('LFS001', 'Oriflame Festive Surface', ['Surface', 'Rail'], 8),
})
