import { useMemo, useState } from 'react'
import Icon from './Icon.jsx'
import EditRequestChanges from './EditRequestChanges.jsx'
import PersonNameFields from './PersonNameFields.jsx'
import DateRangePicker from './DateRangePicker.jsx'
import { card, btnPrimary, btnSecondary } from './ui.js'
import { useAuth } from '../context/AuthContext.jsx'
import { lookupPincode } from '../data/geo.js'
import { joinName } from '../utils/personName.js'
import { PSECTION_LABEL, addPartnerEditRequest } from '../data/partnerEditRequests.js'
import {
  Field, SelectField, Section, KycDocCard, IdentificationRow,
  LABEL, INPUT, INPUT_OK, DOCUMENT_TYPES, GSTIN_FORMAT,
} from '../pages/client/NewClient.jsx'

// Update Partner Request — the partner onboarding steps, same fields in the same
// arrangement, opened on an active partner. Whatever is changed becomes a request that
// goes through Partner Approvals; nothing is written to the partner until it is approved.
// (Pricing has its own flow and is not part of this request.)
const STEPS = [
  { key: 'partner', label: 'Partner Info', icon: 'building' },
  { key: 'contact', label: 'Contact Info', icon: 'onboarding' },
  { key: 'registrations', label: 'GSTIN Info', icon: 'shield' },
  { key: 'billing', label: 'Billing Info', icon: 'invoice' },
  { key: 'documents', label: 'KYC', icon: 'mis' },
]
const PARTNER_PAYMENT_TYPES = ['Credit Partner', 'Prepaid Partner', 'Cash Partner', 'Prepaid Franchisee Commission']
const BILLING_PERIODS = ['Weekly', 'Fortnightly', 'Monthly']
const emailOk = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())
const formatMobile = (v) => (v.length > 5 ? `${v.slice(0, 5)} ${v.slice(5)}` : v)
const uid = () => Math.random().toString(36).slice(2, 8)

const PARTNER_FIELDS = [['partnerName', 'Partner name'], ['pan', 'PAN card number'], ['partnerPaymentType', 'Partner payment type'], ['legalName', 'Legal entity name'], ['address', 'Registered address'], ['pincode', 'Pincode'], ['city', 'City'], ['state', 'State'], ['bankAccountName', 'Account name'], ['bankAccountNumber', 'Account number'], ['ifscCode', 'IFSC code']]
const CONTACT_FIELDS = [['pocName', 'POC Name'], ['pocMobile', 'POC Mobile'], ['pocEmail', 'POC Email']]
const BILLING_FIELDS = [['contractStart', 'Contract duration (start)'], ['contractEnd', 'Contract duration (end)'], ['billingPeriod', 'Billing period']]
const ID_FIELDS = [['idNumber', 'GSTIN'], ['address', 'Registered address'], ['pincode', 'Pincode'], ['city', 'City'], ['state', 'State']]

function splitName(c) {
  const [first = '', ...rest] = String(c.pocName ?? '').split(' ')
  return { pocFirstName: c.pocFirstName ?? first, pocLastName: c.pocLastName ?? rest.join(' ') }
}

export default function PartnerEditRequestForm({ partner, onCancel, onSubmitted }) {
  const { user } = useAuth()
  const d = useMemo(() => partner.details ?? {}, [partner])

  const orig = useMemo(() => {
    const pt = { partnerType: partner.type, partnerName: partner.organisationName, pan: '', partnerPaymentType: '', legalName: '', address: '', pincode: '', city: '', state: '', bankAccountName: '', bankAccountNumber: '', ifscCode: '', ...d.partner }
    const c0 = { pocName: partner.pocName ?? '', pocMobile: '', pocEmail: partner.orgEmail ?? '', ...d.contact }
    const contact = { ...c0, ...splitName(c0) }
    contact.pocName = joinName(contact.pocFirstName, contact.pocLastName)
    const billing = { contractStart: '', contractEnd: '', billingPeriod: BILLING_PERIODS[1], ...d.billing }
    const ids = (d.identifications ?? []).map((r) => ({ idType: 'GSTIN', country: 'India', ...r }))
    return { partner: pt, contact, billing, ids }
  }, [partner, d])

  const [step, setStep] = useState(0)
  const [pt, setPt] = useState(orig.partner)
  const [ct, setCt] = useState(orig.contact)
  const [bl, setBl] = useState(orig.billing)
  const [ids, setIds] = useState(orig.ids)
  const [pinStatus, setPinStatus] = useState('idle')
  const [justAdded, setJustAdded] = useState(null)
  const [kycReplace, setKycReplace] = useState({})
  const [kycNew, setKycNew] = useState([])
  const [reason, setReason] = useState('')

  const setP = (k, v) => setPt((c) => ({ ...c, [k]: v }))
  const setT = (k, v) => setCt((c) => ({ ...c, [k]: v }))

  function changePincode(v) {
    setP('pincode', v)
    if (!/^\d{6}$/.test(v)) { setPinStatus('idle'); setPt((c) => ({ ...c, pincode: v, city: '', state: '' })); return }
    setPinStatus('loading')
    lookupPincode(v).then((r) => {
      setPt((c) => (c.pincode === v ? { ...c, city: r?.city ?? '', state: r?.state ?? '' } : c))
      setPinStatus(r ? 'found' : 'not-found')
    })
  }

  const updateId = (rowId, key, value) =>
    setIds((rows) => rows.map((r) => {
      if (r.id !== rowId) return r
      const o = orig.ids.find((x) => x.id === rowId)
      if (o && (key === 'city' || key === 'pincodeState') && r.pincode === o.pincode) return r
      return { ...r, [key]: value }
    }))
  const addId = () => {
    const id = `new-${uid()}`
    setIds((rows) => [...rows, { id, isNew: true, idType: 'GSTIN', idNumber: '', country: 'India', address: '', pincode: '', city: '', state: '', document: null }])
    setJustAdded(id)
  }

  const changes = useMemo(() => {
    const out = []
    const diff = (section, cur, o, defs, revert) => defs.forEach(([id, label]) => {
      if (String(cur[id] ?? '') !== String(o[id] ?? '')) out.push({ id: `${section}.${id}`, section, sectionLabel: PSECTION_LABEL[section], kind: 'update', fieldId: id, label, from: o[id] ?? '', to: cur[id] ?? '', undo: () => revert(id) })
    })
    diff('partner', pt, orig.partner, PARTNER_FIELDS, (id) => setPt((c) => ({ ...c, [id]: orig.partner[id] })))
    diff('contact', ct, orig.contact, CONTACT_FIELDS, (id) => setCt((c) => (id === 'pocName' ? { ...c, pocFirstName: orig.contact.pocFirstName, pocLastName: orig.contact.pocLastName, pocName: orig.contact.pocName } : { ...c, [id]: orig.contact[id] })))
    ids.forEach((r, i) => {
      if (r.isNew) {
        out.push({ id: `reg.${r.id}`, section: 'registrations', sectionLabel: PSECTION_LABEL.registrations, kind: 'add', label: `New GSTIN${r.state ? ` · ${r.state}` : ''}`, from: '', text: `${r.idType} ${r.idNumber || '—'} · ${[r.address, r.city, r.state, r.pincode].filter(Boolean).join(', ') || 'details pending'}`, to: { idType: r.idType, idNumber: r.idNumber, country: r.country, address: r.address, pincode: r.pincode, city: r.city, state: r.state, document: r.document ? { name: r.document.name } : null }, undo: () => setIds((rows) => rows.filter((x) => x.id !== r.id)) })
        return
      }
      const o = orig.ids.find((x) => x.id === r.id)
      ID_FIELDS.forEach(([f, label]) => {
        if (String(r[f] ?? '') !== String(o[f] ?? '')) out.push({ id: `reg.${r.id}.${f}`, section: 'registrations', sectionLabel: PSECTION_LABEL.registrations, kind: 'update', rowId: r.id, fieldId: f, label: `GSTIN ${i + 1} · ${label}`, from: o[f] ?? '', to: r[f], undo: () => setIds((rows) => rows.map((x) => (x.id === r.id ? { ...x, [f]: o[f] } : x))) })
      })
      if (r.document && r.document !== o.document) out.push({ id: `reg.${r.id}.document`, section: 'registrations', sectionLabel: PSECTION_LABEL.registrations, kind: 'update', rowId: r.id, fieldId: 'document', label: `GSTIN ${i + 1} · GSTIN document`, from: o.document?.name ?? '', to: r.document.name, undo: () => setIds((rows) => rows.map((x) => (x.id === r.id ? { ...x, document: o.document } : x))) })
    })
    diff('billing', bl, orig.billing, BILLING_FIELDS, (id) => setBl((c) => ({ ...c, [id]: orig.billing[id] })))
    Object.entries(kycReplace).forEach(([type, f]) => out.push({ id: `kyc.${type}`, section: 'documents', sectionLabel: PSECTION_LABEL.documents, kind: 'add', label: `${type} · replaced`, from: '', to: { type, fileName: f.name }, undo: () => setKycReplace((m) => { const n = { ...m }; delete n[type]; return n }) }))
    kycNew.forEach((k) => out.push({ id: `kyc.new.${k.id}`, section: 'documents', sectionLabel: PSECTION_LABEL.documents, kind: 'add', label: 'New document', from: '', to: { type: k.type, fileName: k.file?.name ?? '' }, undo: () => setKycNew((r) => r.filter((x) => x.id !== k.id)) }))
    return out
  }, [pt, ct, bl, ids, kycReplace, kycNew, orig])
  const countFor = (key) => changes.filter((c) => c.section === key).length

  const blockers = []
  if (pt.partnerName.trim() === '') blockers.push('Partner name is required')
  if (pt.pan.trim().length !== 10) blockers.push('PAN must be 10 characters')
  if (pt.address.trim() === '') blockers.push('Registered address is required')
  if (!/^\d{6}$/.test(pt.pincode) || pinStatus === 'not-found') blockers.push('Enter a valid pincode')
  if (ct.pocEmail.trim() === '' || !emailOk(ct.pocEmail)) blockers.push('POC email must be valid')
  if (ct.pocMobile && ct.pocMobile.length !== 10) blockers.push('POC mobile must be 10 digits')
  ids.filter((r) => r.isNew).forEach((r) => { if (!(r.state && GSTIN_FORMAT.test(r.idNumber) && r.address.trim() && /^\d{6}$/.test(r.pincode) && r.document)) blockers.push('Complete the new GSTIN (state, number, document, address, pincode) or remove it') })
  kycNew.forEach((k) => { if (!k.file) blockers.push(`Upload the file for ${k.type}`) })
  const canSubmit = changes.length > 0 && reason.trim().length > 0 && blockers.length === 0

  function submit() {
    const clean = changes.map(({ undo, ...c }) => c) // eslint-disable-line no-unused-vars
    onSubmitted(addPartnerEditRequest({ partnerId: partner.id, partnerName: partner.organisationName, changes: clean, reason: reason.trim(), raisedBy: user?.name ?? 'You' }))
  }

  const was = (cur, o) => (String(cur ?? '') !== String(o ?? '') ? `Was: ${o || '—'}` : undefined)
  const existingDocs = d.documents ?? []

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-end gap-2 text-xs text-slate-500">
        <span className="font-medium text-slate-600">Approval route</span>
        <span className="rounded-full bg-violet-50 px-2.5 py-1 font-medium text-violet-700">Supply Admin</span>
        <span>→</span>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">Applied to partner</span>
      </div>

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
            <Field label="Partner type" locked value={pt.partnerType} />
            <Field label="Partner name" required value={pt.partnerName} onChange={(e) => setP('partnerName', e.target.value)} hint={was(pt.partnerName, orig.partner.partnerName)} />
            <Field label="Legal entity name" value={pt.legalName} onChange={(e) => setP('legalName', e.target.value)} hint={was(pt.legalName, orig.partner.legalName)} />
            <Field label="PAN card number" required value={pt.pan} onChange={(e) => setP('pan', e.target.value.toUpperCase().slice(0, 10))} hint={was(pt.pan, orig.partner.pan)} error={pt.pan.length > 0 && pt.pan.length !== 10} />
            <SelectField label="Partner payment type" required value={pt.partnerPaymentType} onChange={(v) => setP('partnerPaymentType', v)} options={PARTNER_PAYMENT_TYPES} placeholder="Select" hint={was(pt.partnerPaymentType, orig.partner.partnerPaymentType)} />
          </div>
          <label className="block sm:col-span-2 lg:col-span-4">
            <span className={LABEL}>Registered address<span className="text-brand-orange-dark">*</span></span>
            <textarea value={pt.address} onChange={(e) => setP('address', e.target.value)} rows={2} placeholder="Building, street, area" className={`${INPUT} ${INPUT_OK}`} />
            {was(pt.address, orig.partner.address) && <p className="mt-1 text-[11px] text-slate-400">{was(pt.address, orig.partner.address)}</p>}
          </label>
          <Field label="Pincode" required value={pt.pincode} inputMode="numeric" maxLength={6} onChange={(e) => changePincode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="600058" error={pinStatus === 'not-found'} hint={pinStatus === 'loading' ? 'Looking up…' : pinStatus === 'not-found' ? 'Pincode not found' : was(pt.pincode, orig.partner.pincode)} />
          <Field label="City" required locked value={pt.city} placeholder="City from pincode" hint={was(pt.city, orig.partner.city)} />
          <Field label="State" required locked value={pt.state} placeholder="State from pincode" hint={was(pt.state, orig.partner.state)} />
          <Field label="Country" required locked value="India" />
          <div className="-mb-2 mt-2 sm:col-span-2 lg:col-span-4">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Bank details</span>
          </div>
          <Field label="Account name" value={pt.bankAccountName} onChange={(e) => setP('bankAccountName', e.target.value)} hint={was(pt.bankAccountName, orig.partner.bankAccountName)} />
          <Field label="Account number" value={pt.bankAccountNumber} inputMode="numeric" onChange={(e) => setP('bankAccountNumber', e.target.value.replace(/\D/g, '').slice(0, 18))} hint={was(pt.bankAccountNumber, orig.partner.bankAccountNumber)} />
          <Field label="IFSC code" value={pt.ifscCode} onChange={(e) => setP('ifscCode', e.target.value.toUpperCase().slice(0, 11))} hint={was(pt.ifscCode, orig.partner.ifscCode)} />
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
          </div>
        </Section>
      )}

      {step === 2 && (
        <div className={`space-y-5 p-6 ${card}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm text-slate-600">Registrations on this partner</span>
            <div className="flex items-center gap-3">
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{ids.length} {ids.length === 1 ? 'GSTIN' : 'GSTINs'}</span>
              <button type="button" onClick={addId} className={`${btnSecondary} !px-3 !py-1.5 text-xs`}>
                <Icon name="plus" className="h-3.5 w-3.5" />
                Add another GSTIN
              </button>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Partner name" locked value={pt.partnerName} />
            <Field label="PAN card number" locked value={pt.pan} />
          </div>
          {ids.map((row, i) => (
            <IdentificationRow key={row.id} row={row} index={i} onUpdate={updateId} onRemove={() => setIds((rows) => rows.filter((x) => x.id !== row.id))} removable={Boolean(row.isNew)} companyPan={pt.pan} highlight={row.id === justAdded} />
          ))}
        </div>
      )}

      {step === 3 && (
        <Section>
          <div className="grid gap-4 sm:col-span-2 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-4">
            <DateRangePicker label="Contract duration" required className="sm:col-span-2" start={bl.contractStart} end={bl.contractEnd} onChange={({ start, end }) => setBl((c) => ({ ...c, contractStart: start, contractEnd: end }))} />
            <SelectField label="Billing period" required value={bl.billingPeriod} onChange={(v) => setBl((c) => ({ ...c, billingPeriod: v }))} options={BILLING_PERIODS} hint={was(bl.billingPeriod, orig.billing.billingPeriod)} />
          </div>
        </Section>
      )}

      {step === 4 && (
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
                  <button key={type} type="button" onClick={() => setKycNew((rows) => (added ? rows.filter((k) => k.type !== type) : [...rows, { id: uid(), type, file: null }]))} className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${added ? 'border-brand-orange bg-brand-orange/5 text-brand-orange-dark' : 'border-slate-200 bg-white text-slate-600 hover:border-brand-orange/50'}`}>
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
        <label className="mt-4 block">
          <span className={LABEL}>Reason for the change <span className="text-rose-500">*</span></span>
          <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Explain in as much detail as possible" className={`${INPUT} ${INPUT_OK}`} />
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
