// Update Client Request — any change to an ALREADY APPROVED client's onboarding
// record (company, contact, registrations, billing & contract, KYC documents,
// or a free-text "other" change). Pricing and Configuration keep their own flows.
//
// Approval route (decided by who raises it):
//   Sales Executive raises  → Sales Admin → Finance Admin → applied
//   Sales Admin raises      →               Finance Admin → applied
// Live values stay untouched until the last approval. In-memory only.
import { ACTIVE_CLIENTS_SEED } from './clients.js'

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
// type: text | select | date | number | email | tel | bool.  `top` mirrors a value onto the client row.
const PAYMENT_TYPES = ['Credit Customer', 'Prepaid Customer', 'Cash Customer', 'Prepaid Franchisee Commission']
const BILLING_PERIODS = ['Immediate', 'Weekly', 'Fortnightly', 'Monthly']
const BILL_PRINT_FORMATS = ['Format - 1', 'Format - 2', 'Format - 3']
const ORG_TYPES = ['Company', 'Partnership', 'Proprietorship', 'LLP', 'Trust', 'Society']
const ID_TYPES = ['GSTIN', 'TAN', 'CIN', 'Other']
const DOC_TYPES = ['PAN Card', 'GST Certificate', 'Cancelled Cheque', 'Address Proof', 'Contract / Agreement', 'Other']

export const EDIT_SECTIONS = [
  {
    id: 'company', label: 'Company', path: 'company', icon: 'building',
    fields: [
      { id: 'legalName', label: 'Legal name', top: 'name' },
      { id: 'tradeName', label: 'Trade name' },
      { id: 'organisationType', label: 'Organisation type', type: 'select', options: ORG_TYPES },
      { id: 'paymentType', label: 'Payment type', type: 'select', options: PAYMENT_TYPES, top: 'paymentType' },
      { id: 'pan', label: 'PAN' },
      { id: 'fullAddress', label: 'Registered address', wide: true },
      { id: 'pincode', label: 'Pincode', type: 'pin' },
      { id: 'city', label: 'City', top: 'city' },
      { id: 'state', label: 'State', type: 'state', top: 'state' },
      { id: 'tanNumber', label: 'TAN' },
      { id: 'msmeNumber', label: 'MSME / Udyam no.' },
      { id: 'sacNumber', label: 'SAC no.' },
      { id: 'hsnNumber', label: 'HSN no.' },
    ],
  },
  {
    id: 'contact', label: 'Contact', path: 'contact', icon: 'user',
    fields: [
      { id: 'pocName', label: 'POC name', type: 'person', parts: ['pocFirstName', 'pocLastName'], wide: true },
      { id: 'pocMobile', label: 'POC mobile', type: 'tel' },
      { id: 'pocEmail', label: 'POC email', type: 'email' },
      { id: 'opsEmail', label: 'Operations email', type: 'email' },
      { id: 'financeEmail', label: 'Finance email', type: 'email' },
      { id: 'salesPerson', label: 'Sales person' },
    ],
  },
  {
    id: 'registrations', label: 'Registrations', icon: 'shield', kind: 'list',
    // existing rows are edited field by field; new ones are added as whole rows
    fields: [
      { id: 'idNumber', label: 'Number' },
      { id: 'address', label: 'Address', wide: true },
      { id: 'pincode', label: 'Pincode', type: 'pin' },
      { id: 'city', label: 'City' },
      { id: 'state', label: 'State', type: 'state' },
    ],
  },
  {
    id: 'billing', label: 'Billing & contract', path: 'billing', icon: 'invoice',
    fields: [
      { id: 'contractStart', label: 'Contract start', type: 'date' },
      { id: 'contractEnd', label: 'Contract end', type: 'date', top: 'contractEnd' },
      { id: 'billingPeriod', label: 'Billing period', type: 'select', options: BILLING_PERIODS },
      { id: 'billPrintFormat', label: 'Bill print format', type: 'select', options: BILL_PRINT_FORMATS },
      { id: 'creditLimit', label: 'Credit limit (₹)', type: 'number' },
      { id: 'expectedVolumeKg', label: 'Expected volume (kg)', type: 'number' },
      { id: 'securityDepositAmount', label: 'Security deposit (₹)', type: 'number' },
      { id: 'taxExemption', label: 'Tax exemption', type: 'bool' },
      { id: 'fuelSurchargeExemption', label: 'Fuel surcharge exemption', type: 'bool' },
    ],
  },
  { id: 'documents', label: 'KYC documents', icon: 'file', kind: 'documents' },
  { id: 'other', label: 'Other change', icon: 'edit', kind: 'other' },
]
export const REGISTRATION_TYPES = ID_TYPES
export const DOCUMENT_TYPES = DOC_TYPES

// ── Reading current values ───────────────────────────────────────────────────
export const activeClientById = (id) => ACTIVE_CLIENTS_SEED.find((c) => c.id === id) ?? null
export const currentValue = (client, section, field) => {
  const d = client?.details?.[section.path] ?? {}
  if (field.type === 'person') return [d.pocFirstName, d.pocLastName].filter(Boolean).join(' ') || d.pocName || ''
  return d[field.id] ?? ''
}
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
    const section = EDIT_SECTIONS.find((s) => s.id === ch.section)
    if (ch.kind === 'other') continue // a note for the team; nothing to write
    if (ch.section === 'registrations') {
      const ids = details.identifications ?? (details.identifications = [])
      if (ch.kind === 'add') ids.push({ id: Date.now() + ids.length, ...ch.to })
      else { const r = ids.find((x) => x.id === ch.rowId); if (r) r[ch.fieldId] = ch.to }
      continue
    }
    if (ch.section === 'documents') {
      const docs = details.documents ?? (details.documents = [])
      docs.push({ id: Date.now() + docs.length, type: ch.to.type, file: { name: ch.to.fileName } })
      continue
    }
    const bucket = details[section.path] ?? (details[section.path] = {})
    const field = section.fields.find((f) => f.id === ch.fieldId)
    if (field?.type === 'person') {
      const [first, ...rest] = String(ch.to).split(' ')
      bucket.pocFirstName = first
      bucket.pocLastName = rest.join(' ')
      bucket.pocName = ch.to
    } else bucket[ch.fieldId] = ch.to
    if (field?.top) client[field.top] = ch.to
  }
}

// ── Examples ─────────────────────────────────────────────────────────────────
const upd = (section, fieldId, label, from, to) => ({ id: `${section}-${fieldId}`, section, sectionLabel: EDIT_SECTIONS.find((s) => s.id === section).label, kind: 'update', fieldId, label, from, to })
addEditRequest({
  clientId: 'nykaa', clientName: 'Nykaa', raisedBy: 'Sonal Kapoor', raisedAt: '2 hours ago',
  reason: 'Finance team has moved; invoices should go to the new mailbox. Contract also renewed for a year.',
  changes: [
    upd('contact', 'financeEmail', 'Finance email', 'finance@nykaa.com', 'accounts.payable@nykaa.com'),
    upd('billing', 'contractEnd', 'Contract end', '2027-01-01', '2028-01-01'),
  ],
})
addEditRequest({
  clientId: 'oriflame', clientName: 'Oriflame', raisedBy: 'Priya Sharma', raisedAt: '5 hours ago', fromAdmin: true,
  reason: 'New warehouse GST registration in Bengaluru; credit limit raised after Q3 review.',
  changes: [
    { id: 'reg-new-1', section: 'registrations', sectionLabel: 'Registrations', kind: 'add', label: 'New GSTIN · Bengaluru', from: '', to: { idType: 'GSTIN', idNumber: '29AAACO1234F1Z5', address: 'Whitefield warehouse', pincode: '560066', city: 'Bengaluru', state: 'Karnataka' } },
    upd('billing', 'creditLimit', 'Credit limit (₹)', '500000', '800000'),
  ],
})
addEditRequest({
  clientId: 'wow-skin-science', clientName: 'Wow Skin Science', raisedBy: 'Sonal Kapoor', raisedAt: 'Yesterday', stage: EDIT_STAGE.REJECTED,
  reason: 'Switch billing to weekly.', comment: 'Weekly billing needs a signed addendum — attach it and raise again.',
  changes: [upd('billing', 'billingPeriod', 'Billing period', 'Fortnightly', 'Weekly')],
})
