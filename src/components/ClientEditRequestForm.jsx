import { useMemo, useState } from 'react'
import Icon from './Icon.jsx'
import EditRequestChanges from './EditRequestChanges.jsx'
import AddPricingFlow from './AddPricingFlow.jsx'
import PersonNameFields from './PersonNameFields.jsx'
import DateRangePicker from './DateRangePicker.jsx'
import DatePicker from './DatePicker.jsx'
import { ModeTags } from './ModeSelect.jsx'
import { card, btnPrimary, btnSecondary } from './ui.js'
import { useAuth } from '../context/AuthContext.jsx'
import { clientPricings } from '../data/clients.js'
import { groupById } from '../data/groups.js'
import { lookupPincode } from '../data/geo.js'
import { LT_USERS } from '../data/users.js'
import { TIER_BADGE } from '../data/pricing.js'
import { joinName } from '../utils/personName.js'
import { SECTION_LABEL, addEditRequest } from '../data/clientEditRequests.js'
import {
  Field, SelectField, DefaultFlagSelect, Toggle, Section, UploadTile, KycDocCard, IdentificationRow,
  LABEL, INPUT, INPUT_OK, CUSTOMER_TYPES, PAYMENT_TYPES, PAYMENT_TYPE_CODE, BILLING_PERIODS, BILL_PRINT_FORMATS, DEFAULT_BILL_PRINT_FORMAT,
  DEPOSIT_PAYMENT_TYPES, VOLUME_UNITS, DEFAULT_CFT_FACTOR, DOCUMENT_TYPES, BILLING_DOCUMENT_TYPES, GSTIN_FORMAT,
} from '../pages/client/NewClient.jsx'

// Update Client Request — the onboarding wizard's six steps, same fields in the same
// arrangement, opened on an approved client. Whatever is changed becomes a request that
// goes through Client Approvals; nothing is written to the client until it is approved.
const STEPS = [
  { key: 'company', label: 'Company Info', icon: 'building' },
  { key: 'contact', label: 'Contact Info', icon: 'onboarding' },
  { key: 'registrations', label: 'GSTIN Info', icon: 'shield' },
  { key: 'billing', label: 'Billing Info', icon: 'invoice' },
  { key: 'pricing', label: 'Pricing', icon: 'tag' },
  { key: 'documents', label: 'KYC', icon: 'mis' },
]
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
const formatMobile = (v) => (v.length > 5 ? `${v.slice(0, 5)} ${v.slice(5)}` : v)
const uid = () => Math.random().toString(36).slice(2, 8)

const COMPANY_FIELDS = [['legalName', 'Legal entity name'], ['tradeName', 'Trade name'], ['pan', 'PAN card number'], ['customerType', 'Customer Type'], ['paymentType', 'Customer payment type'], ['fullAddress', 'Registered address'], ['pincode', 'Pincode'], ['city', 'City'], ['state', 'State'], ['sacNumber', 'SAC number'], ['hsnNumber', 'HSN number'], ['tanNumber', 'TAN number'], ['msmeNumber', 'UDYAM number']]
const CONTACT_FIELDS = [['pocName', 'POC Name'], ['pocMobile', 'POC Mobile'], ['pocEmail', 'POC Email'], ['salesPerson', 'Sales Person'], ['opsEmail', 'Ops Email'], ['financeEmail', 'Finance Email']]
const BILLING_FIELDS = [['contractStart', 'Contract duration (start)'], ['contractEnd', 'Contract duration (end)'], ['contractExecutionDate', 'Contract Submission Date'], ['billingPeriod', 'Billing period'], ['billPrintFormat', 'Bill print format'], ['creditLimit', 'Maximum credit limit (₹)'], ['expectedVolumeKg', 'Monthly Vol. Expectation'], ['volumeUnit', 'Volume unit'], ['securityDeposit', 'Security deposit required'], ['securityDepositAmount', 'Security deposit amount (₹)'], ['securityDepositPaid', 'Security deposit paid'], ['depositPaymentDate', 'Deposit payment date'], ['depositPaymentType', 'Deposit payment type'], ['depositReferenceNo', 'Deposit reference no.']]
const ID_FIELDS = [['idNumber', 'GSTIN'], ['address', 'Registered address'], ['pincode', 'Pincode'], ['city', 'City'], ['state', 'State']]
const CFT_TYPES = ['Surface', 'Air', 'Rail', 'Water/Other']

function splitName(c) {
  const [first = '', ...rest] = String(c.pocName ?? '').split(' ')
  return { pocFirstName: c.pocFirstName ?? first, pocLastName: c.pocLastName ?? rest.join(' ') }
}

export default function ClientEditRequestForm({ client, onCancel, onSubmitted }) {
  const { user, hasFunction } = useAuth()
  const fromAdmin = hasFunction('client-approvals.manage-onboarding')
  const d = useMemo(() => client.details ?? {}, [client])

  // What is live today (normalised once) vs the working copy being edited.
  const orig = useMemo(() => {
    const company = { groupName: groupById(client.groupId)?.name ?? '—', legalName: '', tradeName: '', pan: '', customerType: '', paymentType: '', fullAddress: '', pincode: '', city: '', state: '', country: 'India', sacNumber: '', hsnNumber: '', tanNumber: '', msmeNumber: '', ...d.company }
    const c0 = { pocMobile: '', pocEmail: '', opsEmail: '', financeEmail: '', salesPerson: '', ...d.contact }
    const contact = { ...c0, ...splitName(c0) }
    contact.pocName = joinName(contact.pocFirstName, contact.pocLastName)
    const billing = {
      contractStart: '', contractEnd: '', contractExecutionDate: '', billingPeriod: BILLING_PERIODS[2], billPrintFormat: DEFAULT_BILL_PRINT_FORMAT, creditLimit: '', expectedVolumeKg: '', volumeUnit: VOLUME_UNITS[0],
      securityDeposit: false, securityDepositAmount: '', securityDepositPaid: 'No', depositPaymentDate: '', depositPaymentType: DEPOSIT_PAYMENT_TYPES[0], depositReferenceNo: '',
      ...d.billing,
    }
    billing.securityDeposit = Boolean(billing.securityDeposit)
    const cft = Object.fromEntries(CFT_TYPES.map((t) => [t, String(d.billing?.cftConversions?.find((r) => r.type === t)?.conversion ?? DEFAULT_CFT_FACTOR)]))
    const ids = (d.identifications ?? []).map((r) => ({ country: 'India', ...r }))
    return { company, contact, billing, cft, ids }
  }, [client, d])

  const [step, setStep] = useState(0)
  const [co, setCo] = useState(orig.company)
  const [ct, setCt] = useState(orig.contact)
  const [bl, setBl] = useState(orig.billing)
  const [cft, setCft] = useState(orig.cft)
  const [ids, setIds] = useState(orig.ids)
  const [panFile, setPanFile] = useState(null)
  const [pinStatus, setPinStatus] = useState('idle')
  const [justAdded, setJustAdded] = useState(null)
  const [kycReplace, setKycReplace] = useState({}) // existing doc type -> File
  const [kycNew, setKycNew] = useState([]) // [{ id, type, file }]
  const [billAdds, setBillAdds] = useState([]) // [{ id, type, fileName }]
  const [pricingAdds, setPricingAdds] = useState([])
  const [addingPricing, setAddingPricing] = useState(false)
  const [others, setOthers] = useState([])
  const [other, setOther] = useState({ title: '', detail: '' })
  const [reason, setReason] = useState('')

  const setC = (k, v) => setCo((c) => ({ ...c, [k]: v }))
  const setT = (k, v) => setCt((c) => ({ ...c, [k]: v }))
  const setB = (k, v) => setBl((c) => ({ ...c, [k]: v }))

  function changePincode(v) {
    setC('pincode', v)
    if (!/^\d{6}$/.test(v)) { setPinStatus('idle'); setCo((c) => ({ ...c, pincode: v, city: '', state: '' })); return }
    setPinStatus('loading')
    lookupPincode(v).then((r) => {
      setCo((c) => (c.pincode === v ? { ...c, city: r?.city ?? '', state: r?.state ?? '' } : c))
      setPinStatus(r ? 'found' : 'not-found')
    })
  }

  const updateId = (rowId, key, value) =>
    setIds((rows) => rows.map((r) => {
      if (r.id !== rowId) return r
      const o = orig.ids.find((x) => x.id === rowId)
      // The row's pincode lookup runs on mount — it must not count as an edit while the pincode is unchanged.
      if (o && (key === 'city' || key === 'pincodeState') && r.pincode === o.pincode) return r
      return { ...r, [key]: value }
    }))
  const addId = () => {
    const id = `new-${uid()}`
    setIds((rows) => [...rows, { id, isNew: true, idType: 'GSTIN', idNumber: '', country: 'India', address: '', pincode: '', city: '', state: '', document: null }])
    setJustAdded(id)
  }

  // ── Every change = what differs from live + everything added ────────────────
  const changes = useMemo(() => {
    const out = []
    const diff = (section, cur, o, defs, revert) => defs.forEach(([id, label]) => {
      if (String(cur[id] ?? '') !== String(o[id] ?? '')) out.push({ id: `${section}.${id}`, section, sectionLabel: SECTION_LABEL[section], kind: 'update', fieldId: id, label, from: o[id] ?? '', to: cur[id] ?? '', undo: () => revert(id) })
    })
    diff('company', co, orig.company, COMPANY_FIELDS, (id) => setCo((c) => ({ ...c, [id]: orig.company[id] })))
    if (panFile) out.push({ id: 'company.panDocument', section: 'company', sectionLabel: SECTION_LABEL.company, kind: 'update', fieldId: 'panDocument', label: 'PAN card document', from: d.company?.panDocument?.name ?? '', to: panFile.name, undo: () => setPanFile(null) })
    diff('contact', ct, orig.contact, CONTACT_FIELDS, (id) => setCt((c) => (id === 'pocName' ? { ...c, pocFirstName: orig.contact.pocFirstName, pocLastName: orig.contact.pocLastName, pocName: orig.contact.pocName } : { ...c, [id]: orig.contact[id] })))
    ids.forEach((r, i) => {
      if (r.isNew) {
        out.push({ id: `reg.${r.id}`, section: 'registrations', sectionLabel: SECTION_LABEL.registrations, kind: 'add', label: `New GSTIN${r.state ? ` · ${r.state}` : ''}`, from: '', text: `${r.idType} ${r.idNumber || '—'} · ${[r.address, r.city, r.state, r.pincode].filter(Boolean).join(', ') || 'details pending'}`, to: { idType: r.idType, idNumber: r.idNumber, country: r.country, address: r.address, pincode: r.pincode, city: r.city, state: r.state, document: r.document ? { name: r.document.name } : null }, undo: () => setIds((rows) => rows.filter((x) => x.id !== r.id)) })
        return
      }
      const o = orig.ids.find((x) => x.id === r.id)
      ID_FIELDS.forEach(([f, label]) => {
        if (String(r[f] ?? '') !== String(o[f] ?? '')) out.push({ id: `reg.${r.id}.${f}`, section: 'registrations', sectionLabel: SECTION_LABEL.registrations, kind: 'update', rowId: r.id, fieldId: f, label: `GSTIN ${i + 1} · ${label}`, from: o[f] ?? '', to: r[f], undo: () => setIds((rows) => rows.map((x) => (x.id === r.id ? { ...x, [f]: o[f] } : x))) })
      })
      if (r.document && r.document !== o.document) out.push({ id: `reg.${r.id}.document`, section: 'registrations', sectionLabel: SECTION_LABEL.registrations, kind: 'update', rowId: r.id, fieldId: 'document', label: `GSTIN ${i + 1} · GSTIN document`, from: o.document?.name ?? '', to: r.document.name, undo: () => setIds((rows) => rows.map((x) => (x.id === r.id ? { ...x, document: o.document } : x))) })
    })
    diff('billing', bl, orig.billing, BILLING_FIELDS, (id) => setBl((c) => ({ ...c, [id]: orig.billing[id] })))
    CFT_TYPES.forEach((t) => {
      if (cft[t] !== orig.cft[t]) out.push({ id: `billing.cft:${t}`, section: 'billing', sectionLabel: SECTION_LABEL.billing, kind: 'update', fieldId: `cft:${t}`, label: `Volumetric factor · ${t} (1 CFT = Kg)`, from: orig.cft[t], to: cft[t], undo: () => setCft((c) => ({ ...c, [t]: orig.cft[t] })) })
    })
    billAdds.forEach((b) => out.push({ id: `billdoc.${b.id}`, section: 'billing', sectionLabel: SECTION_LABEL.billing, kind: 'add', label: `Billing document · ${b.type}`, from: '', text: b.fileName, to: { type: b.type, fileName: b.fileName }, undo: () => setBillAdds((r) => r.filter((x) => x.id !== b.id)) }))
    pricingAdds.forEach((p) => out.push({ id: `pricing.${p._id}`, section: 'pricing', sectionLabel: SECTION_LABEL.pricing, kind: 'add', label: 'New pricing', from: '', text: `${p.name} · ${p.modes.join(', ')}${p.intraRate != null ? ` · Intra ₹${p.intraRate}/kg` : ''}`, to: { ...p, _id: undefined }, undo: () => setPricingAdds((r) => r.filter((x) => x._id !== p._id)) }))
    Object.entries(kycReplace).forEach(([type, f]) => out.push({ id: `kyc.${type}`, section: 'documents', sectionLabel: SECTION_LABEL.documents, kind: 'add', label: `${type} · replaced`, from: '', to: { type, fileName: f.name }, undo: () => setKycReplace((m) => { const n = { ...m }; delete n[type]; return n }) }))
    kycNew.forEach((k) => out.push({ id: `kyc.new.${k.id}`, section: 'documents', sectionLabel: SECTION_LABEL.documents, kind: 'add', label: 'New document', from: '', to: { type: k.type, fileName: k.file?.name ?? '' }, undo: () => setKycNew((r) => r.filter((x) => x.id !== k.id)) }))
    others.forEach((o) => out.push({ id: `other.${o.id}`, section: 'other', sectionLabel: SECTION_LABEL.other, kind: 'other', label: o.title, from: '', to: o.detail, undo: () => setOthers((r) => r.filter((x) => x.id !== o.id)) }))
    return out
  }, [co, ct, bl, cft, ids, panFile, billAdds, pricingAdds, kycReplace, kycNew, others, orig, d])
  const countFor = (key) => changes.filter((c) => c.section === key).length

  // Things that stop a submit.
  const blockers = []
  if (co.legalName.trim() === '') blockers.push('Legal entity name is required')
  if (co.pan.trim().length !== 10) blockers.push('PAN must be 10 characters')
  if (co.fullAddress.trim() === '') blockers.push('Registered address is required')
  if (!/^\d{6}$/.test(co.pincode) || pinStatus === 'not-found') blockers.push('Enter a valid pincode')
  if (ct.pocEmail.trim() === '' || !emailOk(ct.pocEmail)) blockers.push('POC email must be valid')
  if (ct.opsEmail.trim() && !emailOk(ct.opsEmail)) blockers.push('Ops email must be valid')
  if (ct.financeEmail.trim() && !emailOk(ct.financeEmail)) blockers.push('Finance email must be valid')
  if (ct.pocMobile && ct.pocMobile.length !== 10) blockers.push('POC mobile must be 10 digits')
  ids.filter((r) => r.isNew).forEach((r) => { if (!(r.state && GSTIN_FORMAT.test(r.idNumber) && r.address.trim() && /^\d{6}$/.test(r.pincode) && r.document)) blockers.push('Complete the new GSTIN (state, number, document, address, pincode) or remove it') })
  kycNew.forEach((k) => { if (!k.file) blockers.push(`Upload the file for ${k.type}`) })
  const canSubmit = changes.length > 0 && reason.trim().length > 0 && blockers.length === 0

  function submit() {
    const clean = changes.map(({ undo, ...c }) => c) // eslint-disable-line no-unused-vars
    onSubmitted(addEditRequest({ clientId: client.id, clientName: client.name, changes: clean, reason: reason.trim(), raisedBy: user?.name ?? 'You', fromAdmin }))
  }

  const was = (cur, o, fmt = (x) => x) => (String(cur ?? '') !== String(o ?? '') ? `Was: ${fmt(o) || '—'}` : undefined)
  const salesPeople = [...new Set([orig.contact.salesPerson, ...LT_USERS.filter((u) => /sales/i.test(u.roleLabel ?? '')).map((u) => u.name)].filter(Boolean))]
  const tier = client.pricingProfile?.tier ?? client.tier
  const existingPricings = clientPricings(client)
  const existingDocs = d.documents ?? []
  const billDocRows = BILLING_DOCUMENT_TYPES.map((type) => ({ type, files: (d.billing?.billingDocuments ?? []).find((r) => r.type === type)?.files ?? [] }))

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-500">Same steps as onboarding. Change anything, add a GSTIN, document or pricing — nothing goes live until it is approved.</p>
        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <span className="font-medium text-slate-600">Approval route</span>
          {!fromAdmin && <><span className="rounded-full bg-violet-50 px-2.5 py-1 font-medium text-violet-700">Sales Admin</span><span>→</span></>}
          <span className="rounded-full bg-sky-50 px-2.5 py-1 font-medium text-sky-700">Finance Admin</span>
          <span>→</span>
          <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">Applied to client</span>
        </div>
      </div>

      {/* Stepper — same as onboarding, every step open from the start */}
      <div className={`${card} px-6 py-5`}>
        <div className="flex items-center">
          {STEPS.map((s, i) => (
            <div key={s.key} className="flex flex-1 items-center last:flex-none">
              <button type="button" onClick={() => setStep(i)} className="flex flex-col items-center gap-2">
                <span className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-colors ${i === step ? 'bg-brand-orange text-white' : countFor(s.key) > 0 ? 'bg-violet-100 text-violet-600' : 'bg-slate-100 text-slate-400'}`}>
                  <Icon name={s.icon} className="h-[18px] w-[18px]" />
                  {countFor(s.key) > 0 && <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-600 px-1 text-[10px] font-semibold text-white">{countFor(s.key)}</span>}
                </span>
                <span className={`text-xs font-medium ${i === step ? 'text-slate-900' : countFor(s.key) > 0 ? 'text-violet-600' : 'text-slate-400'}`}>{s.label}</span>
              </button>
              {i < STEPS.length - 1 && <div className="mx-2 h-px flex-1 bg-slate-200" />}
            </div>
          ))}
        </div>
      </div>

      {step === 0 && (
        <Section>
          <div className="grid gap-4 sm:col-span-2 sm:grid-cols-3 lg:col-span-4">
            <Field label="Customer group" locked value={co.groupName} />
            <Field label="Legal entity name" required value={co.legalName} onChange={(e) => setC('legalName', e.target.value)} hint={was(co.legalName, orig.company.legalName)} />
            <Field label="Trade name" value={co.tradeName} onChange={(e) => setC('tradeName', e.target.value)} hint={was(co.tradeName, orig.company.tradeName)} />
            <Field label="PAN card number" required value={co.pan} onChange={(e) => setC('pan', e.target.value.toUpperCase().slice(0, 10))} hint={was(co.pan, orig.company.pan)} error={co.pan.length > 0 && co.pan.length !== 10} />
            <SelectField label="Customer Type" required value={co.customerType} onChange={(v) => setC('customerType', v)} options={CUSTOMER_TYPES} placeholder="Select" hint={was(co.customerType, orig.company.customerType)} />
            <SelectField label="Customer payment type" required value={co.paymentType} onChange={(v) => setC('paymentType', v)} options={PAYMENT_TYPES} placeholder="Select" renderOption={(t) => `${t} (${PAYMENT_TYPE_CODE[t]})`} hint={was(co.paymentType, orig.company.paymentType)} />
          </div>
          <label className="block sm:col-span-2 lg:col-span-4">
            <span className={LABEL}>Registered address<span className="text-brand-orange-dark">*</span></span>
            <textarea value={co.fullAddress} onChange={(e) => setC('fullAddress', e.target.value)} rows={2} placeholder="Building, street, area" className={`${INPUT} ${INPUT_OK}`} />
            {was(co.fullAddress, orig.company.fullAddress) && <p className="mt-1 text-[11px] text-slate-400">{was(co.fullAddress, orig.company.fullAddress)}</p>}
          </label>
          <Field label="Pincode" required value={co.pincode} inputMode="numeric" maxLength={6} onChange={(e) => changePincode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="410208" error={pinStatus === 'not-found'} hint={pinStatus === 'loading' ? 'Looking up…' : pinStatus === 'not-found' ? 'Pincode not found' : was(co.pincode, orig.company.pincode)} />
          <Field label="City" required locked value={co.city} placeholder="City from pincode" hint={was(co.city, orig.company.city)} />
          <Field label="State" required locked value={co.state} placeholder="State from pincode" hint={was(co.state, orig.company.state)} />
          <Field label="Country" required locked value={co.country} />
          <div className="-mb-2 mt-2 sm:col-span-2 lg:col-span-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">If applicable</span>
          </div>
          <Field label="SAC number" value={co.sacNumber} onChange={(e) => setC('sacNumber', e.target.value)} placeholder="Optional" hint={was(co.sacNumber, orig.company.sacNumber) ?? 'For services, e.g. 996511'} />
          <Field label="HSN number" value={co.hsnNumber} onChange={(e) => setC('hsnNumber', e.target.value)} placeholder="Optional" hint={was(co.hsnNumber, orig.company.hsnNumber) ?? 'For goods, e.g. 8704'} />
          <Field label="TAN number" value={co.tanNumber} onChange={(e) => setC('tanNumber', e.target.value.toUpperCase())} placeholder="Optional" hint={was(co.tanNumber, orig.company.tanNumber) ?? 'e.g. DELA12345B'} />
          <Field label="UDYAM number" value={co.msmeNumber} onChange={(e) => setC('msmeNumber', e.target.value)} placeholder="Optional" hint={was(co.msmeNumber, orig.company.msmeNumber) ?? 'e.g. UDYAM-MH-01-0000001'} />
        </Section>
      )}

      {step === 1 && (
        <Section>
          <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-4">
            <PersonNameFields label="POC Name" className="sm:col-span-2" labelClassName={LABEL} inputClassName={`${INPUT} ${INPUT_OK}`} first={ct.pocFirstName} last={ct.pocLastName} onFirst={(v) => setCt((c) => ({ ...c, pocFirstName: v, pocName: joinName(v, c.pocLastName) }))} onLast={(v) => setCt((c) => ({ ...c, pocLastName: v, pocName: joinName(c.pocFirstName, v) }))} />
            <label className="block">
              <span className={LABEL}>POC Mobile<span className="text-brand-orange-dark">*</span></span>
              <div className="flex items-center rounded-xl border border-slate-200 bg-white transition-colors focus-within:border-brand-orange focus-within:outline focus-within:outline-2 focus-within:outline-brand-orange/20">
                <span className="select-none border-r border-slate-200 px-3.5 text-sm font-medium text-slate-600">+91</span>
                <input type="tel" inputMode="numeric" value={formatMobile(ct.pocMobile)} onChange={(e) => setT('pocMobile', e.target.value.replace(/\D/g, '').slice(0, 10))} placeholder="99999 99999" className="w-full min-w-0 rounded-xl border-0 bg-transparent px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none" />
              </div>
              {ct.pocMobile.length > 0 && ct.pocMobile.length < 10 ? <p className="mt-1 text-[11px] text-slate-400">{10 - ct.pocMobile.length} more digits</p> : was(ct.pocMobile, orig.contact.pocMobile) && <p className="mt-1 text-[11px] text-slate-400">{was(ct.pocMobile, orig.contact.pocMobile)}</p>}
            </label>
            <Field label="POC Email" required type="email" value={ct.pocEmail} onChange={(e) => setT('pocEmail', e.target.value)} placeholder="dispatch@company.in" error={ct.pocEmail.trim().length > 0 && !emailOk(ct.pocEmail)} hint={ct.pocEmail.trim().length > 0 && !emailOk(ct.pocEmail) ? 'Enter a valid email' : was(ct.pocEmail, orig.contact.pocEmail)} />
            <div className="border-t border-slate-100 sm:col-span-2 lg:col-span-4" />
            <SelectField label="Sales Person" labelInfo="LT employee who owns this account — you or anyone who reports to you" required value={ct.salesPerson} onChange={(v) => setT('salesPerson', v)} options={salesPeople} hint={was(ct.salesPerson, orig.contact.salesPerson)} />
            <Field label="Ops Email" type="email" value={ct.opsEmail} onChange={(e) => setT('opsEmail', e.target.value)} placeholder="name@company.in" error={ct.opsEmail.trim().length > 0 && !emailOk(ct.opsEmail)} hint={ct.opsEmail.trim().length > 0 && !emailOk(ct.opsEmail) ? 'Enter a valid email' : was(ct.opsEmail, orig.contact.opsEmail)} />
            <Field label="Finance Email" type="email" value={ct.financeEmail} onChange={(e) => setT('financeEmail', e.target.value)} placeholder="name@company.in" error={ct.financeEmail.trim().length > 0 && !emailOk(ct.financeEmail)} hint={ct.financeEmail.trim().length > 0 && !emailOk(ct.financeEmail) ? 'Enter a valid email' : was(ct.financeEmail, orig.contact.financeEmail)} />
          </div>
          <div className="flex items-center gap-2.5 rounded-xl bg-sky-50/70 px-4 py-2.5 ring-1 ring-sky-100 sm:col-span-2 lg:col-span-4">
            <Icon name="info" className="h-4 w-4 shrink-0 text-sky-600" />
            <p className="truncate whitespace-nowrap text-[11px] text-slate-600">
              <span className="font-semibold text-slate-800">Please fill with attention.</span> The POC is the <span className="font-medium text-slate-800">Primary User</span>; changing them changes who owns the client's portal and app account.
            </p>
          </div>
        </Section>
      )}

      {step === 2 && (
        <div className={`space-y-5 p-6 ${card}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-slate-600">Registrations on this client</span>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{ids.length} {ids.length === 1 ? 'GSTIN' : 'GSTINs'}</span>
              <button type="button" onClick={addId} className={`${btnSecondary} !px-3 !py-1.5 text-xs`}>
                <Icon name="plus" className="h-3.5 w-3.5" />
                Add another GSTIN
              </button>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Legal entity name" locked value={co.legalName} />
            <Field label="PAN card number" locked value={co.pan} />
            <div>
              <span className={LABEL}>Upload PAN Card<span className="text-brand-orange-dark">*</span></span>
              <UploadTile file={panFile ?? d.company?.panDocument} onFile={(f) => setPanFile(f)} />
            </div>
          </div>
          {ids.map((row, i) => (
            <IdentificationRow key={row.id} row={row} index={i} onUpdate={updateId} onRemove={() => setIds((rows) => rows.filter((x) => x.id !== row.id))} removable={Boolean(row.isNew)} companyPan={co.pan} highlight={row.id === justAdded} />
          ))}
        </div>
      )}

      {step === 3 && (
        <Section>
          <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-4">
            <DateRangePicker label="Contract duration" required className="sm:col-span-2" start={bl.contractStart} end={bl.contractEnd} onChange={({ start, end }) => setBl((c) => ({ ...c, contractStart: start, contractEnd: end }))} />
            <DatePicker label="Contract Submission Date" required labelInfo="Date the contract was finalised" value={bl.contractExecutionDate} onChange={(v) => setB('contractExecutionDate', v)} />
            <SelectField label="Billing period" required value={bl.billingPeriod} onChange={(v) => setB('billingPeriod', v)} options={BILLING_PERIODS} hint={was(bl.billingPeriod, orig.billing.billingPeriod)} />
            <DefaultFlagSelect label="Bill print format" required value={bl.billPrintFormat} onChange={(v) => setB('billPrintFormat', v)} options={BILL_PRINT_FORMATS} defaultValue={DEFAULT_BILL_PRINT_FORMAT} />
            <Field label="Maximum credit limit (₹)" type="number" min="0" value={bl.creditLimit} onChange={(e) => setB('creditLimit', e.target.value.replace(/[^\d.]/g, ''))} placeholder="5,00,000" hint={was(bl.creditLimit, orig.billing.creditLimit) ?? 'No orders beyond limit until paid.'} />
            <label className="block sm:col-span-2">
              <span className={LABEL}>Monthly Vol. Expectation</span>
              <div className="flex items-center rounded-xl border border-slate-200 bg-white transition-colors focus-within:border-brand-orange focus-within:outline focus-within:outline-2 focus-within:outline-brand-orange/20">
                <input type="number" min="0" value={bl.expectedVolumeKg} onChange={(e) => setB('expectedVolumeKg', e.target.value.replace(/[^\d.]/g, ''))} placeholder="1" className="w-full min-w-0 rounded-xl border-0 bg-transparent px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none" />
                <div className="flex shrink-0 gap-0.5 border-l border-slate-200 p-1">
                  {VOLUME_UNITS.map((u) => (
                    <button key={u} type="button" onClick={() => setB('volumeUnit', u)} className={`rounded-lg px-3 py-1 text-xs font-medium transition-colors ${bl.volumeUnit === u ? 'bg-slate-900 text-white' : 'text-slate-500 hover:bg-slate-100'}`}>{u}</button>
                  ))}
                </div>
              </div>
            </label>
          </div>

          <div className="sm:col-span-2 lg:col-span-4">
            <span className={LABEL}>Volumetric conversion factor</span>
            <p className="-mt-1 mb-2.5 text-xs text-slate-400">Converts volumetric weight in CFT to chargeable weight in Kg. Default {DEFAULT_CFT_FACTOR} is used if the client doesn't specify or it's left blank.</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {CFT_TYPES.map((t) => (
                <label key={t} className="block rounded-2xl border border-slate-200/80 bg-slate-50/40 p-3 transition-colors focus-within:border-brand-orange/50 focus-within:bg-white">
                  <span className="text-xs font-semibold text-slate-600">{t}</span>
                  <span className="mt-2 flex items-center gap-2">
                    <span className="shrink-0 text-xs text-slate-400">1 CFT =</span>
                    <input type="number" min="0" step="0.1" value={cft[t]} onChange={(e) => setCft((c) => ({ ...c, [t]: e.target.value.replace(/[^\d.]/g, '') }))} placeholder={DEFAULT_CFT_FACTOR} className={`${INPUT} ${INPUT_OK} !w-full min-w-0 !px-2.5 !py-1.5`} />
                    <span className="shrink-0 text-xs text-slate-400">Kg</span>
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-4">
            <span className={LABEL}>Upload documents<span className="font-normal text-slate-400">· files already on record stay; add more below</span></span>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {billDocRows.map((row) => {
                const added = billAdds.filter((b) => b.type === row.type)
                const total = row.files.length + added.length
                return (
                  <div key={row.type} className="flex flex-col gap-2 rounded-2xl border border-slate-200/80 bg-slate-50/40 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600">{row.type}</span>
                      {total > 0 && <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">{total}</span>}
                    </div>
                    {total > 0 && (
                      <ul className="space-y-1">
                        {row.files.map((f, i) => <li key={`${f.name}-${i}`} className="truncate rounded-lg bg-white px-2.5 py-1.5 text-xs text-slate-600 ring-1 ring-slate-200/70">{f.name}</li>)}
                        {added.map((b) => (
                          <li key={b.id} className="flex items-center justify-between gap-2 rounded-lg bg-violet-50/60 px-2.5 py-1.5 text-xs text-slate-600 ring-1 ring-violet-200">
                            <span className="truncate">{b.fileName}</span>
                            <button type="button" onClick={() => setBillAdds((r) => r.filter((x) => x.id !== b.id))} className="shrink-0 font-medium text-rose-500 hover:underline">Remove</button>
                          </li>
                        ))}
                      </ul>
                    )}
                    <label className="mt-auto inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-dashed border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-brand-orange/50">
                      <Icon name="plus" className="h-3.5 w-3.5 shrink-0" />
                      {total > 0 ? 'Add more' : 'Add files'}
                      <input type="file" multiple className="hidden" onChange={(e) => { const fs = [...e.target.files]; setBillAdds((r) => [...r, ...fs.map((f) => ({ id: uid(), type: row.type, fileName: f.name }))]); e.target.value = '' }} />
                    </label>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-3 sm:col-span-2 lg:col-span-4">
            <Toggle label="Security deposit required" checked={bl.securityDeposit} onChange={(v) => setB('securityDeposit', v)} />
            {bl.securityDeposit && (
              <div className="mt-3 grid gap-4 border-t border-slate-100 pt-3 sm:grid-cols-2 lg:grid-cols-5">
                <Field label="Amount (₹)" type="number" min="0" value={bl.securityDepositAmount} onChange={(e) => setB('securityDepositAmount', e.target.value.replace(/[^\d.]/g, ''))} placeholder="0" />
                <div>
                  <span className="mb-1.5 block text-xs font-medium text-slate-600">Paid</span>
                  <div className="flex w-fit rounded-xl bg-slate-100 p-1 text-sm">
                    {['Yes', 'No'].map((v) => (
                      <button key={v} type="button" onClick={() => setB('securityDepositPaid', v)} className={`rounded-lg px-4 py-1 font-medium transition-colors ${bl.securityDepositPaid === v ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500'}`}>{v}</button>
                    ))}
                  </div>
                </div>
                {bl.securityDepositPaid === 'Yes' && (
                  <>
                    <DatePicker label="Payment date" value={bl.depositPaymentDate} onChange={(v) => setB('depositPaymentDate', v)} />
                    <SelectField label="Payment type" value={bl.depositPaymentType} onChange={(v) => setB('depositPaymentType', v)} options={DEPOSIT_PAYMENT_TYPES} />
                    <Field label="Reference no." value={bl.depositReferenceNo} onChange={(e) => setB('depositReferenceNo', e.target.value)} placeholder="UTR / cheque / txn no." />
                  </>
                )}
              </div>
            )}
          </div>

          <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50 sm:col-span-2 lg:col-span-4">
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">Upcoming features</span>
              <span className="rounded-full bg-slate-200/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">Coming soon</span>
            </div>
            <div className="pointer-events-none flex select-none flex-wrap gap-x-8 gap-y-3 px-4 py-3.5 opacity-80" aria-disabled="true">
              <Toggle label="Is centralised payment" checked={false} onChange={() => {}} disabled />
              <Toggle label="Tax exemption" checked={false} onChange={() => {}} disabled />
              <Toggle label="Fuel surcharge exemption" checked={false} onChange={() => {}} disabled />
            </div>
          </div>
        </Section>
      )}

      {step === 4 && (
        <div className={`overflow-hidden ${card}`}>
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
            <div className="flex flex-wrap items-center gap-3">
              {pricingAdds.length > 0 && (
                <span className="inline-flex items-center gap-2 rounded-xl bg-emerald-50 px-3.5 py-1.5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white"><Icon name="approve" className="h-3 w-3" /></span>
                  Pricing added ({pricingAdds.length})
                </span>
              )}
              <button type="button" onClick={() => setAddingPricing(true)} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-brand-orange-dark transition-colors hover:bg-orange-50">
                <Icon name="plus" className="h-3.5 w-3.5" />
                {pricingAdds.length > 0 ? 'Add another pricing' : 'Add pricing'}
              </button>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 text-xs text-slate-500">
              {tier && <><span className="font-medium text-slate-600">Tier</span><span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${TIER_BADGE[tier] ?? 'bg-slate-100 text-slate-600'}`}>{tier}</span></>}
              {bl.expectedVolumeKg !== '' && <span>Expected {(Number(bl.expectedVolumeKg) / (bl.volumeUnit === 'Kg' ? 1000 : 1)).toLocaleString('en-IN', { maximumFractionDigits: 3 })} {bl.volumeUnit === 'Kg' ? 'tonne' : 'CFT'} / month</span>}
            </div>
          </div>
          <div className="space-y-2 border-t border-slate-100 p-4">
            {existingPricings.map((p) => (
              <div key={p.pricingName || p.name} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/40 px-4 py-3 text-sm">
                <span className="font-medium text-slate-800">{p.pricingName || p.name}</span>
                <ModeTags modes={p.modes} />
                {p.intraRate != null && <span className="text-xs text-slate-400">Intra ₹{p.intraRate}/kg</span>}
                {p.isDefault && <span className="rounded bg-orange-50 px-1.5 text-[10px] font-semibold uppercase text-brand-orange-dark">Default</span>}
                <span className="ml-auto text-xs text-slate-400">Live now</span>
              </div>
            ))}
            {pricingAdds.map((p) => (
              <div key={p._id} className="flex flex-wrap items-center gap-3 rounded-2xl border border-dashed border-violet-300 bg-violet-50/50 px-4 py-3 text-sm">
                <span className="font-medium text-slate-800">{p.name}</span>
                <ModeTags modes={p.modes} />
                {p.intraRate != null && <span className="text-xs text-slate-400">Intra ₹{p.intraRate}/kg</span>}
                <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-semibold text-violet-700">New</span>
                <button type="button" onClick={() => setPricingAdds((r) => r.filter((x) => x._id !== p._id))} className="ml-auto text-xs font-medium text-rose-500 hover:underline">Remove</button>
              </div>
            ))}
          </div>
          <AddPricingFlow
            open={addingPricing}
            onClose={() => setAddingPricing(false)}
            client={client}
            existingNames={[...existingPricings.map((p) => p.pricingName || p.name), ...pricingAdds.map((p) => p.name)]}
            onSubmit={(pricing) => { setPricingAdds((r) => [...r, { ...pricing, _id: uid() }]); setAddingPricing(false) }}
          />
        </div>
      )}

      {step === 5 && (
        <div className={`space-y-5 p-6 ${card}`}>
          <div>
            <span className={LABEL}>Add more documents</span>
            <div className="flex flex-wrap gap-2">
              {existingDocs.map((doc) => (
                <span key={doc.id} title="Already on record" className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl border border-brand-orange/30 bg-brand-orange/5 px-3.5 py-2 text-xs font-medium text-brand-orange-dark">
                  <Icon name="approve" className="h-3.5 w-3.5 shrink-0" />
                  {doc.type}
                </span>
              ))}
              {DOCUMENT_TYPES.filter((t) => t !== 'PAN Card' && t !== 'GST Certificate' && !existingDocs.some((x) => x.type === t)).map((type) => {
                const added = kycNew.some((k) => k.type === type)
                return (
                  <button key={type} type="button" onClick={() => setKycNew((rows) => (added ? rows.filter((k) => k.type !== type) : [...rows, { id: uid(), type, file: null }]))} className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${added ? 'border-brand-orange/40 bg-brand-orange/5 text-brand-orange-dark' : 'border-slate-200 bg-slate-50/60 text-slate-600 hover:border-brand-orange/40'}`}>
                    <Icon name={added ? 'approve' : 'plus'} className="h-3.5 w-3.5 shrink-0" />
                    {type}
                  </button>
                )
              })}
            </div>
          </div>
          <div className="space-y-2">
            {existingDocs.map((doc) => (
              <KycDocCard key={doc.id} label={doc.type} file={kycReplace[doc.type] ?? doc.file} locked={Boolean(doc.file)} onUpload={(f) => setKycReplace((m) => ({ ...m, [doc.type]: f }))} />
            ))}
            {kycNew.map((k) => (
              <KycDocCard key={k.id} label={k.type} file={k.file} onUpload={(f) => setKycNew((rows) => rows.map((x) => (x.id === k.id ? { ...x, file: f } : x)))} />
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between">
        <div className="flex gap-3">
          {step > 0 && <button type="button" onClick={() => setStep((s) => s - 1)} className={btnSecondary}>Previous</button>}
        </div>
        {step < STEPS.length - 1 && <button type="button" onClick={() => setStep((s) => s + 1)} className={btnPrimary}>Next</button>}
      </div>

      <section className={`${card} p-5`}>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Your request</h2>
          <span className="text-xs text-slate-400">{changes.length} change{changes.length === 1 ? '' : 's'}</span>
        </div>
        {changes.length === 0 ? (
          <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-400">Nothing yet — change a field in any step above.</p>
        ) : (
          <EditRequestChanges changes={changes} onRemove={(ch) => changes.find((c) => c.id === ch.id)?.undo()} />
        )}

        <div className="mt-4 rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-4">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <span className="text-sm font-semibold text-slate-800">Anything else</span>
            <span className="text-[11px] text-slate-400">For a change none of the steps cover</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] sm:items-end">
            <label className="block"><span className={LABEL}>What needs to change</span><input value={other.title} onChange={(e) => setOther({ ...other, title: e.target.value })} placeholder="e.g. Add a second billing contact" className={`${INPUT} ${INPUT_OK}`} /></label>
            <label className="block"><span className={LABEL}>Details</span><input value={other.detail} onChange={(e) => setOther({ ...other, detail: e.target.value })} placeholder="Describe exactly what should be added, updated or removed." className={`${INPUT} ${INPUT_OK}`} /></label>
            <button type="button" disabled={!other.title.trim() || !other.detail.trim()} onClick={() => { setOthers((r) => [...r, { id: uid(), title: other.title.trim(), detail: other.detail.trim() }]); setOther({ title: '', detail: '' }) }} className={`${btnSecondary} !py-2 text-xs disabled:cursor-not-allowed disabled:opacity-40`}>
              <Icon name="plus" className="h-3.5 w-3.5" /> Add to request
            </button>
          </div>
        </div>

        <label className="mt-4 block">
          <span className={LABEL}>Reason for the change <span className="text-rose-500">*</span></span>
          <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this needed? Approvers see this first." className={`${INPUT} ${INPUT_OK}`} />
        </label>
        {blockers.length > 0 && changes.length > 0 && <p className="mt-3 text-xs text-rose-600">Fix first: {[...new Set(blockers)].join(' · ')}</p>}
        <div className="mt-4 flex items-center justify-end gap-3">
          <span className="text-xs text-slate-400">Live values stay as they are until approved.</span>
          <button type="button" onClick={onCancel} className={btnSecondary}>Cancel</button>
          <button type="button" disabled={!canSubmit} onClick={submit} className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-40`}>Submit for approval</button>
        </div>
      </section>
    </div>
  )
}
