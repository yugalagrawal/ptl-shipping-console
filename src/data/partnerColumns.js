// Every partner detail that can be shown as a column in My Partners (and exported to CSV).
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const fmtIso = (iso) => {
  if (!iso) return ''
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : `${String(d.getDate()).padStart(2, '0')} ${MON[d.getMonth()]} ${d.getFullYear()}`
}
const months = (a, b) => {
  if (!a || !b) return ''
  const x = new Date(a), y = new Date(b)
  const m = (y.getFullYear() - x.getFullYear()) * 12 + (y.getMonth() - x.getMonth()) + (y.getDate() >= x.getDate() ? 0 : -1) + 1
  return m > 0 ? `${m} ${m === 1 ? 'month' : 'months'}` : ''
}
const d = (p) => p.details ?? {}

export const PARTNER_COLUMN_GROUPS = ['Basic', 'Location', 'Contact', 'Billing & contract', 'Bank', 'Tax & registration']

export const PARTNER_COLUMNS = [
  { id: 'partner', label: 'Partner', group: 'Basic', fixed: true, default: true, get: (p) => p.organisationName },
  { id: 'type', label: 'Type', group: 'Basic', default: true, get: (p) => p.type ?? '' },
  { id: 'status', label: 'Status', group: 'Basic', default: true, get: (p) => p.status ?? '' },
  { id: 'onboarded', label: 'Onboarded', group: 'Basic', default: true, get: (p) => p.onboardedOn ?? '' },
  { id: 'legalName', label: 'Legal entity name', group: 'Basic', get: (p) => d(p).partner?.legalName ?? '' },
  { id: 'payment', label: 'Payment type', group: 'Basic', get: (p) => d(p).partner?.partnerPaymentType ?? '' },
  { id: 'kyc', label: 'KYC documents', group: 'Basic', get: (p) => (p.kycDocsTotal ? `${p.kycDocsCount ?? 0} of ${p.kycDocsTotal}` : '') },

  { id: 'city', label: 'City', group: 'Location', default: true, get: (p) => p.city ?? '' },
  { id: 'state', label: 'State', group: 'Location', get: (p) => d(p).partner?.state ?? '' },
  { id: 'pincode', label: 'Pincode', group: 'Location', get: (p) => d(p).partner?.pincode ?? '' },
  { id: 'address', label: 'Registered address', group: 'Location', get: (p) => d(p).partner?.address ?? '' },

  { id: 'poc', label: 'POC', group: 'Contact', default: true, get: (p) => [p.pocName, p.pocPhone].filter((x) => x && x !== '—').join(' · ') },
  { id: 'pocName', label: 'POC name', group: 'Contact', get: (p) => p.pocName ?? '' },
  { id: 'pocPhone', label: 'POC phone', group: 'Contact', get: (p) => p.pocPhone ?? '' },
  { id: 'pocEmail', label: 'POC email', group: 'Contact', get: (p) => d(p).contact?.pocEmail ?? '' },
  { id: 'orgEmail', label: 'Organisation email', group: 'Contact', get: (p) => p.orgEmail ?? '' },

  { id: 'billing', label: 'Billing period', group: 'Billing & contract', get: (p) => d(p).billing?.billingPeriod ?? '' },
  { id: 'contractStart', label: 'Contract start', group: 'Billing & contract', get: (p) => fmtIso(d(p).billing?.contractStart) },
  { id: 'contractEnd', label: 'Contract end', group: 'Billing & contract', get: (p) => fmtIso(d(p).billing?.contractEnd) },
  { id: 'contractDuration', label: 'Contract duration', group: 'Billing & contract', get: (p) => months(d(p).billing?.contractStart, d(p).billing?.contractEnd) },

  { id: 'bankName', label: 'Account name', group: 'Bank', get: (p) => d(p).partner?.bankAccountName ?? '' },
  { id: 'bankNo', label: 'Account number', group: 'Bank', get: (p) => d(p).partner?.bankAccountNumber ?? '' },
  { id: 'ifsc', label: 'IFSC code', group: 'Bank', get: (p) => d(p).partner?.ifscCode ?? '' },

  { id: 'gstin', label: 'GSTIN', group: 'Tax & registration', get: (p) => d(p).identifications?.[0]?.idNumber ?? '' },
  { id: 'allIds', label: 'All registered GSTINs', group: 'Tax & registration', get: (p) => (d(p).identifications ?? []).map((i) => i.idNumber).filter(Boolean).join(', ') },
  { id: 'pan', label: 'PAN', group: 'Tax & registration', get: (p) => d(p).partner?.pan ?? '' },
]

export const DEFAULT_PARTNER_COLUMN_IDS = PARTNER_COLUMNS.filter((c) => c.default).map((c) => c.id)

// Left-to-right order in the table (the picker shows them grouped instead).
export const PARTNER_TABLE_ORDER = [
  'partner', 'legalName', 'payment', 'poc', 'pocName', 'pocPhone', 'pocEmail', 'orgEmail', 'type', 'city', 'state', 'pincode', 'address', 'status', 'onboarded',
  'kyc', 'billing', 'contractStart', 'contractEnd', 'contractDuration', 'bankName', 'bankNo', 'ifsc', 'gstin', 'allIds', 'pan',
]
