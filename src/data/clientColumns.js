// Every client detail that can be shown as a column in My Clients (and exported to CSV).
// `get` returns plain text so the table and the CSV preview show the same thing.
import { clientCodeFor, clientPricings } from './clients.js'
import { groupById } from './groups.js'

const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const fmtIso = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : `${String(d.getDate()).padStart(2, '0')} ${MON[d.getMonth()]} ${d.getFullYear()}`
}
const inr = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? '' : `₹${Number(v).toLocaleString('en-IN')}`)
const d = (c) => c.details ?? {}
const yn = (v) => (v === true ? 'Yes' : v === false ? 'No' : '')
const months = (a, b) => {
  if (!a || !b) return ''
  const x = new Date(a), y = new Date(b)
  const m = (y.getFullYear() - x.getFullYear()) * 12 + (y.getMonth() - x.getMonth()) + (y.getDate() >= x.getDate() ? 0 : -1) + 1
  return m > 0 ? `${m} ${m === 1 ? 'month' : 'months'}` : ''
}

export const CLIENT_COLUMN_GROUPS = ['Basic', 'Company', 'Location', 'Contact', 'Billing & contract', 'Security deposit', 'Pricing & operations', 'Tax & registration']

// `fixed` columns are always on. `default` columns are on until the user changes the picker.
export const CLIENT_COLUMNS = [
  { id: 'client', label: 'Client', group: 'Basic', fixed: true, default: true, get: (c) => c.name },
  { id: 'code', label: 'Client code', group: 'Basic', get: (c) => clientCodeFor(c.id, (id) => groupById(id)?.name) },
  { id: 'group', label: 'Client group', group: 'Basic', get: (c) => groupById(c.groupId)?.name ?? '' },
  { id: 'type', label: 'Customer type', group: 'Basic', get: (c) => d(c).company?.customerType ?? '' },
  { id: 'tier', label: 'Tier', group: 'Basic', default: true, get: (c) => c.tier ?? '' },
  { id: 'payment', label: 'Payment type', group: 'Basic', get: (c) => c.paymentType ?? '' },
  { id: 'onboarded', label: 'Onboarded', group: 'Basic', default: true, get: (c) => c.onboardedOn ?? '' },

  { id: 'legalName', label: 'Legal entity name', group: 'Company', get: (c) => d(c).company?.legalName ?? '' },
  { id: 'tradeName', label: 'Trade name', group: 'Company', get: (c) => d(c).company?.tradeName ?? '' },
  { id: 'orgType', label: 'Organisation type', group: 'Company', get: (c) => d(c).company?.organisationType ?? '' },

  { id: 'location', label: 'Location', group: 'Location', default: true, get: (c) => [c.city, c.state].filter(Boolean).join(', ') },
  { id: 'city', label: 'City', group: 'Location', get: (c) => c.city ?? '' },
  { id: 'state', label: 'State', group: 'Location', get: (c) => c.state ?? '' },
  { id: 'country', label: 'Country', group: 'Location', get: (c) => d(c).company?.country ?? '' },
  { id: 'pincode', label: 'Pincode', group: 'Location', get: (c) => d(c).company?.pincode ?? '' },
  { id: 'address', label: 'Registered address', group: 'Location', get: (c) => d(c).company?.fullAddress ?? '' },

  { id: 'poc', label: 'POC name', group: 'Contact', get: (c) => d(c).contact?.pocName ?? '' },
  { id: 'phone', label: 'POC phone', group: 'Contact', get: (c) => d(c).contact?.pocMobile ?? '' },
  { id: 'pocEmail', label: 'POC email', group: 'Contact', get: (c) => d(c).contact?.pocEmail ?? '' },
  { id: 'opsEmail', label: 'Ops email', group: 'Contact', get: (c) => d(c).contact?.opsEmail ?? '' },
  { id: 'financeEmail', label: 'Finance email', group: 'Contact', get: (c) => d(c).contact?.financeEmail ?? '' },
  { id: 'sales', label: 'Sales person', group: 'Contact', get: (c) => d(c).contact?.salesPerson ?? '' },

  { id: 'credit', label: 'Credit limit', group: 'Billing & contract', default: true, get: (c) => c.creditLimit ?? '' },
  { id: 'billing', label: 'Billing period', group: 'Billing & contract', get: (c) => d(c).billing?.billingPeriod ?? '' },
  { id: 'billFormat', label: 'Bill print format', group: 'Billing & contract', get: (c) => d(c).billing?.billPrintFormat ?? '' },
  { id: 'centralised', label: 'Centralised payment', group: 'Billing & contract', get: (c) => yn(d(c).billing?.centralisedPayment) },
  { id: 'billingLoc', label: 'Billing location', group: 'Billing & contract', get: (c) => [d(c).billing?.billingBranch, d(c).billing?.billingCity, d(c).billing?.billingState].filter(Boolean).join(', ') },
  { id: 'contractStart', label: 'Contract start', group: 'Billing & contract', get: (c) => fmtIso(d(c).billing?.contractStart) },
  { id: 'contractEnd', label: 'Contract end', group: 'Billing & contract', get: (c) => fmtIso(d(c).billing?.contractEnd || c.contractEnd) },
  { id: 'contractDuration', label: 'Contract duration', group: 'Billing & contract', get: (c) => months(d(c).billing?.contractStart, d(c).billing?.contractEnd) },
  { id: 'contractExecuted', label: 'Contract executed on', group: 'Billing & contract', get: (c) => fmtIso(d(c).billing?.contractExecutionDate) },
  { id: 'volume', label: 'Monthly volume', group: 'Billing & contract', get: (c) => (d(c).billing?.expectedVolumeKg ? `${Number(d(c).billing.expectedVolumeKg).toLocaleString('en-IN')} ${d(c).billing.volumeUnit ?? 'Kg'}` : '') },

  { id: 'depositReq', label: 'Deposit required', group: 'Security deposit', get: (c) => yn(d(c).billing?.securityDeposit) },
  { id: 'deposit', label: 'Deposit amount', group: 'Security deposit', get: (c) => inr(d(c).billing?.securityDepositAmount) },
  { id: 'depositPaid', label: 'Deposit paid', group: 'Security deposit', get: (c) => (d(c).billing?.securityDeposit ? d(c).billing?.securityDepositPaid ?? '' : '') },
  { id: 'depositDate', label: 'Deposit paid on', group: 'Security deposit', get: (c) => fmtIso(d(c).billing?.depositPaymentDate) },
  { id: 'depositType', label: 'Deposit payment type', group: 'Security deposit', get: (c) => (d(c).billing?.securityDeposit ? d(c).billing?.depositPaymentType ?? '' : '') },
  { id: 'depositRef', label: 'Deposit reference no.', group: 'Security deposit', get: (c) => d(c).billing?.depositReferenceNo ?? '' },

  { id: 'rateCards', label: 'Rate cards', group: 'Pricing & operations', get: (c) => clientPricings(c).map((p) => p.name).join(', ') },
  { id: 'modes', label: 'Transport modes', group: 'Pricing & operations', get: (c) => [...new Set(clientPricings(c).flatMap((p) => p.modes ?? []))].join(', ') },
  { id: 'taxExempt', label: 'Tax exemption', group: 'Pricing & operations', get: (c) => yn(d(c).billing?.taxExemption) },
  { id: 'fuelExempt', label: 'Fuel surcharge exemption', group: 'Pricing & operations', get: (c) => yn(d(c).billing?.fuelSurchargeExemption) },
  { id: 'awbSeries', label: 'Dedicated docket series', group: 'Pricing & operations', get: (c) => (c.awbSeries?.prefix ? c.awbSeries.prefix : '') },
  { id: 'kyc', label: 'KYC documents', group: 'Pricing & operations', get: (c) => (c.kycDocsTotal ? `${c.kycDocsCount ?? 0} of ${c.kycDocsTotal}` : '') },

  { id: 'gstin', label: 'GSTIN', group: 'Tax & registration', get: (c) => c.gstin ?? '' },
  { id: 'allIds', label: 'All registered IDs', group: 'Tax & registration', get: (c) => (d(c).identifications ?? []).map((i) => `${i.idType}: ${i.idNumber}`).join(', ') },
  { id: 'pan', label: 'PAN', group: 'Tax & registration', get: (c) => d(c).company?.pan ?? '' },
  { id: 'tan', label: 'TAN', group: 'Tax & registration', get: (c) => d(c).company?.tanNumber ?? '' },
  { id: 'msme', label: 'MSME (Udyam)', group: 'Tax & registration', get: (c) => d(c).company?.msmeNumber ?? '' },
  { id: 'hsn', label: 'HSN number', group: 'Tax & registration', get: (c) => d(c).company?.hsnNumber ?? '' },
  { id: 'sac', label: 'SAC number', group: 'Tax & registration', get: (c) => d(c).company?.sacNumber ?? '' },
]

export const DEFAULT_CLIENT_COLUMN_IDS = CLIENT_COLUMNS.filter((c) => c.default).map((c) => c.id)
