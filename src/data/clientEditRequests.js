// Update Client Request — any change to an ALREADY APPROVED client's onboarding
// record (company, contact, registrations, billing & contract, KYC documents,
// or a free-text "other" change). Pricing and Configuration keep their own flows.
//
// Approval route (decided by who raises it):
//   Sales Executive raises  → Sales Admin → Finance Admin → applied
//   Sales Admin raises      →               Finance Admin → applied
// Live values stay untouched until the last approval. In-memory only.
import { ACTIVE_CLIENTS_SEED, clientPricings } from './clients.js'

export const EDIT_STAGE = {
  SALES: 'sales_review',
  FINANCE: 'finance_review',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
}
export const EDIT_STAGE_LABEL = {
  [EDIT_STAGE.SALES]: 'Update Client Request · Pending Sales Approval',
  [EDIT_STAGE.FINANCE]: 'Update Client Request · Pending Finance Approval',
  [EDIT_STAGE.APPROVED]: 'Update Client Request · Approved',
  [EDIT_STAGE.REJECTED]: 'Update Client Request · Correction Requested',
  [EDIT_STAGE.WITHDRAWN]: 'Update Client Request · Withdrawn',
}
export const EDIT_STAGE_BADGE = {
  [EDIT_STAGE.SALES]: 'bg-violet-50 text-violet-700',
  [EDIT_STAGE.FINANCE]: 'bg-sky-50 text-sky-700',
  [EDIT_STAGE.APPROVED]: 'bg-emerald-50 text-emerald-700',
  [EDIT_STAGE.REJECTED]: 'bg-rose-50 text-rose-700',
  [EDIT_STAGE.WITHDRAWN]: 'bg-slate-100 text-slate-500',
}
export const isOpenEditStage = (st) => st === EDIT_STAGE.SALES || st === EDIT_STAGE.FINANCE

// ── What can be changed ──────────────────────────────────────────────────────
// The sections are the six onboarding steps (+ a free-text "Other change").
export const SECTION_LABEL = {
  company: 'Company Info',
  contact: 'Contact Info',
  registrations: 'GSTIN Info',
  billing: 'Billing Info',
  pricing: 'Pricing',
  documents: 'KYC',
  other: 'Other change',
}
const PATH = { company: 'company', contact: 'contact', billing: 'billing' }
// Values mirrored onto the client row the lists read from.
const TOP = { legalName: 'name', paymentType: 'paymentType', city: 'city', state: 'state', contractEnd: 'contractEnd' }

export const activeClientById = (id) => ACTIVE_CLIENTS_SEED.find((c) => c.id === id) ?? null
export const fmtValue = (v) => (v === true ? 'Yes' : v === false ? 'No' : v === '' || v == null ? '—' : String(v))

// ── Requests ─────────────────────────────────────────────────────────────────
// change = { id, section, sectionLabel, kind: 'update' | 'add' | 'other', label, from, to, note? }
export const EDIT_REQUESTS = []
let seq = 1

export function addEditRequest({ clientId, clientName, changes, reason, raisedBy, raisedAt = 'Just now', fromAdmin = false, stage, comment = '' }) {
  const row = {
    id: `er-${seq++}`, clientId, clientName, changes, reason, raisedBy, raisedAt, fromAdmin, comment,
    stage: stage ?? (fromAdmin ? EDIT_STAGE.FINANCE : EDIT_STAGE.SALES),
  }
  EDIT_REQUESTS.unshift(row)
  return row
}
export const lastEditDecision = (clientId) => EDIT_REQUESTS.find((c) => c.clientId === clientId && c.stage === EDIT_STAGE.REJECTED) ?? null
export const pendingEditRequests = (clientId) => EDIT_REQUESTS.filter((c) => c.clientId === clientId && isOpenEditStage(c.stage))

// Sales Admin's approval passes it to Finance Admin.
export function approveEditAtSales(id) {
  const row = EDIT_REQUESTS.find((c) => c.id === id)
  if (row?.stage === EDIT_STAGE.SALES) row.stage = EDIT_STAGE.FINANCE
  return row
}

// Finance Admin's approval — only now do the changes become part of the client.
export function approveEditAtFinance(id) {
  const row = EDIT_REQUESTS.find((c) => c.id === id)
  if (!row || row.stage !== EDIT_STAGE.FINANCE) return null
  const client = activeClientById(row.clientId)
  if (client) applyChanges(client, row.changes)
  row.stage = EDIT_STAGE.APPROVED
  return row
}
export function rejectEditRequest(id, comment) {
  const row = EDIT_REQUESTS.find((c) => c.id === id)
  if (row) { row.stage = EDIT_STAGE.REJECTED; row.comment = comment }
  return row
}
export function withdrawEditRequest(id) {
  const row = EDIT_REQUESTS.find((c) => c.id === id)
  if (row) row.stage = EDIT_STAGE.WITHDRAWN
  return row
}

function applyChanges(client, changes) {
  const details = client.details ?? (client.details = {})
  for (const ch of changes) {
    if (ch.kind === 'other') continue // a note for the team; nothing to write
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
    } else if (ch.section === 'pricing') {
      const current = clientPricings(client).map(({ ...p }) => p)
      client.pricingProfile = { ...(client.pricingProfile ?? {}), pricings: [...current, { ...ch.to, isDefault: false }] }
    } else if (ch.section === 'billing' && ch.kind === 'add') {
      const docs = (details.billing ??= {}).billingDocuments ?? (details.billing.billingDocuments = [])
      const row = docs.find((d) => d.type === ch.to.type) ?? (docs.push({ id: Date.now(), type: ch.to.type, files: [] }), docs[docs.length - 1])
      row.files = [...(row.files ?? []), { name: ch.to.fileName }]
    } else if (PATH[ch.section]) {
      const bucket = details[PATH[ch.section]] ?? (details[PATH[ch.section]] = {})
      if (ch.fieldId === 'pocName') {
        const [first, ...rest] = String(ch.to).split(' ')
        bucket.pocFirstName = first
        bucket.pocLastName = rest.join(' ')
        bucket.pocName = ch.to
      } else if (ch.fieldId.startsWith('cft:')) {
        const type = ch.fieldId.slice(4)
        const rows = bucket.cftConversions ?? (bucket.cftConversions = [])
        const row = rows.find((r) => r.type === type)
        if (row) row.conversion = ch.to
        else rows.push({ id: rows.length + 1, type, conversion: ch.to })
      } else bucket[ch.fieldId] = ch.fieldId === 'panDocument' ? { name: ch.to } : ch.to
      if (TOP[ch.fieldId]) client[TOP[ch.fieldId]] = ch.to
    }
  }
}

// ── Examples ─────────────────────────────────────────────────────────────────
const upd = (section, fieldId, label, from, to) => ({ id: `${section}-${fieldId}`, section, sectionLabel: SECTION_LABEL[section], kind: 'update', fieldId, label, from, to })
addEditRequest({
  clientId: 'nykaa', clientName: 'Nykaa', raisedBy: 'Sonal Kapoor', raisedAt: '2 hours ago',
  reason: 'Finance team has moved; invoices should go to the new mailbox. Contract also renewed for a year.',
  changes: [
    upd('contact', 'financeEmail', 'Finance Email', 'finance@nykaa.com', 'accounts.payable@nykaa.com'),
    upd('billing', 'contractEnd', 'Contract duration (end)', '2027-01-01', '2028-01-01'),
  ],
})
addEditRequest({
  clientId: 'oriflame', clientName: 'Oriflame', raisedBy: 'Priya Sharma', raisedAt: '5 hours ago', fromAdmin: true,
  reason: 'New warehouse GST registration in Bengaluru; credit limit raised after Q3 review.',
  changes: [
    { id: 'reg-new-1', section: 'registrations', sectionLabel: SECTION_LABEL.registrations, kind: 'add', text: 'GSTIN 29AAACO1234F1Z5 · Whitefield warehouse, Bengaluru, Karnataka, 560066', label: 'New GSTIN · Bengaluru', from: '', to: { idType: 'GSTIN', idNumber: '29AAACO1234F1Z5', address: 'Whitefield warehouse', pincode: '560066', city: 'Bengaluru', state: 'Karnataka' } },
    upd('billing', 'creditLimit', 'Maximum credit limit (₹)', '500000', '800000'),
  ],
})
addEditRequest({
  clientId: 'wow-skin-science', clientName: 'Wow Skin Science', raisedBy: 'Sonal Kapoor', raisedAt: 'Yesterday', stage: EDIT_STAGE.REJECTED,
  reason: 'Switch billing to weekly.', comment: 'Weekly billing needs a signed addendum — attach it and raise again.',
  changes: [upd('billing', 'billingPeriod', 'Billing period', 'Fortnightly', 'Weekly')],
})
