// Update Partner Request — any change to an ALREADY ACTIVE partner's onboarding record
// (partner info, contact, GSTINs, billing & contract, KYC documents). Mirrors the
// Update Client Request, but with a single approval stage (Supply Admin).
// Live values stay untouched until approved. In-memory only.
import { PARTNERS } from './partners.js'

export const PEDIT_STAGE = { PENDING: 'pending', APPROVED: 'approved', REJECTED: 'rejected', WITHDRAWN: 'withdrawn' }
export const PEDIT_STAGE_LABEL = {
  [PEDIT_STAGE.PENDING]: 'Update Partner Request · Pending Approval',
  [PEDIT_STAGE.APPROVED]: 'Update Partner Request · Approved',
  [PEDIT_STAGE.REJECTED]: 'Update Partner Request · Correction Requested',
  [PEDIT_STAGE.WITHDRAWN]: 'Update Partner Request · Withdrawn',
}
export const PEDIT_STAGE_BADGE = {
  [PEDIT_STAGE.PENDING]: 'bg-violet-50 text-violet-700',
  [PEDIT_STAGE.APPROVED]: 'bg-emerald-50 text-emerald-700',
  [PEDIT_STAGE.REJECTED]: 'bg-rose-50 text-rose-700',
  [PEDIT_STAGE.WITHDRAWN]: 'bg-slate-100 text-slate-500',
}

export const PSECTION_LABEL = {
  partner: 'Partner Info',
  contact: 'Contact Info',
  registrations: 'GSTIN Info',
  billing: 'Billing Info',
  documents: 'KYC',
}
const PATH = { partner: 'partner', contact: 'contact', billing: 'billing' }
// Values mirrored onto the partner row the lists read from.
const TOP = { partnerName: 'organisationName', city: 'city', pocName: 'pocName', pocEmail: 'orgEmail' }

export const partnerById = (id) => PARTNERS.find((p) => p.id === id) ?? null

// change = { id, section, sectionLabel, kind: 'update' | 'add', label, from, to, text? }
export const PARTNER_EDIT_REQUESTS = []
let seq = 1

export function addPartnerEditRequest({ partnerId, partnerName, changes, reason, raisedBy, raisedAt = 'Just now', stage = PEDIT_STAGE.PENDING, comment = '' }) {
  const row = { id: `per-${seq++}`, partnerId, partnerName, changes, reason, raisedBy, raisedAt, stage, comment }
  PARTNER_EDIT_REQUESTS.unshift(row)
  return row
}
export const pendingPartnerEdit = (partnerId) => PARTNER_EDIT_REQUESTS.find((r) => r.partnerId === partnerId && r.stage === PEDIT_STAGE.PENDING) ?? null
export const lastPartnerEditDecision = (partnerId) => PARTNER_EDIT_REQUESTS.find((r) => r.partnerId === partnerId && r.stage === PEDIT_STAGE.REJECTED) ?? null

export function approvePartnerEdit(id) {
  const row = PARTNER_EDIT_REQUESTS.find((r) => r.id === id)
  if (!row || row.stage !== PEDIT_STAGE.PENDING) return null
  const partner = partnerById(row.partnerId)
  if (partner) applyChanges(partner, row.changes)
  row.stage = PEDIT_STAGE.APPROVED
  return row
}
export function rejectPartnerEdit(id, comment) {
  const row = PARTNER_EDIT_REQUESTS.find((r) => r.id === id)
  if (row) { row.stage = PEDIT_STAGE.REJECTED; row.comment = comment }
  return row
}
export function withdrawPartnerEdit(id) {
  const row = PARTNER_EDIT_REQUESTS.find((r) => r.id === id)
  if (row) row.stage = PEDIT_STAGE.WITHDRAWN
  return row
}

function applyChanges(partner, changes) {
  const details = partner.details ?? (partner.details = {})
  for (const ch of changes) {
    if (ch.section === 'registrations') {
      const ids = details.identifications ?? (details.identifications = [])
      if (ch.kind === 'add') ids.push({ ...ch.to, document: ch.to.document ?? null, id: Date.now() + ids.length })
      else { const r = ids.find((x) => x.id === ch.rowId); if (r) r[ch.fieldId] = ch.fieldId === 'document' ? { name: ch.to } : ch.to }
    } else if (ch.section === 'documents') {
      const docs = details.documents ?? (details.documents = [])
      const file = { name: ch.to.fileName }
      const existing = docs.find((d) => d.type === ch.to.type)
      if (existing) existing.file = file
      else docs.push({ id: Date.now() + docs.length, type: ch.to.type, file })
    } else if (PATH[ch.section]) {
      const bucket = details[PATH[ch.section]] ?? (details[PATH[ch.section]] = {})
      bucket[ch.fieldId] = ch.to
      if (ch.fieldId === 'pocMobile') partner.pocPhone = `+91${ch.to}`
      if (TOP[ch.fieldId]) partner[TOP[ch.fieldId]] = ch.to
    }
  }
}

// ── Examples ─────────────────────────────────────────────────────────────────
const upd = (section, fieldId, label, from, to) => ({ id: `${section}-${fieldId}`, section, sectionLabel: PSECTION_LABEL[section], kind: 'update', fieldId, label, from, to })
addPartnerEditRequest({
  partnerId: 'PTR-001', partnerName: 'Speedex Logistics', raisedBy: 'Meera Krishnan', raisedAt: '3 hours ago',
  reason: 'Operations mailbox changed; contract renewed for another year.',
  changes: [upd('contact', 'pocEmail', 'POC Email', 'ops@speedex.com', 'dispatch@speedex.com'), upd('billing', 'contractEnd', 'Contract duration (end)', '2027-01-01', '2028-01-01')],
})
addPartnerEditRequest({
  partnerId: 'PTR-003', partnerName: 'Nair Freight Franchise', raisedBy: 'Meera Krishnan', raisedAt: 'Yesterday', stage: PEDIT_STAGE.REJECTED,
  reason: 'Bank account changed.', comment: 'Attach a cancelled cheque for the new account and raise again.',
  changes: [upd('partner', 'ifscCode', 'IFSC code', 'FDRL0001091', 'HDFC0004567')],
})
