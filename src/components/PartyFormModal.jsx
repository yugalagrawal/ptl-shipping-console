import { useMemo, useState } from 'react'
import Icon from './Icon.jsx'
import PersonNameFields from './PersonNameFields.jsx'
import { btnPrimary, btnSecondary } from './ui.js'
import { lookupPincode } from '../data/geo.js'
import { getAllConsignors } from '../data/consignors.js'
import { getAllConsignees } from '../data/consignees.js'
import { joinName, namePartOk, splitName } from '../utils/personName.js'
import { guessSiteType } from '../data/parties.js'

// Add / edit a Consignor or Consignee in Client Configuration — the production
// flow: name (search the catalog or type a new one), POC, then SITES added one
// at a time through an "Add Site" window (type, address, pincode → city/state,
// exact location, operating window, site POC).

const SITE_TYPES = ['Warehouse', 'Factory', 'Store', 'Other']
const SITE_ICON = { Warehouse: '📦', Factory: '🏭', Store: '🏪', Other: '📍' }
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const input =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40 disabled:bg-slate-50 disabled:text-slate-400'
const labelCls = 'mb-1 block text-xs text-slate-400'
const sectionCls = 'text-[11px] font-semibold uppercase tracking-wider text-slate-400'

function Field({ label, required, hint, children }) {
  return (
    <label className="block">
      <span className={labelCls}>
        {label}
        {required && <span className="text-brand-orange-dark"> *</span>}
      </span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  )
}

function Phone({ value, onChange, placeholder = '9845012211' }) {
  return (
    <div className="flex items-center rounded-lg border border-slate-200 bg-white focus-within:outline focus-within:outline-2 focus-within:outline-brand-orange/40">
      <span className="border-r border-slate-200 px-3 text-sm text-slate-600">+91</span>
      <input
        type="text"
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 10))}
        placeholder={placeholder}
        className="w-full rounded-r-lg border-0 bg-transparent px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
      />
    </div>
  )
}

let siteSeq = 1
const blankSite = () => ({
  id: `site-${Date.now()}-${siteSeq++}`,
  siteType: 'Warehouse',
  label: 'Warehouse',
  address: '',
  landmark: '',
  pincode: '',
  locality: '',
  city: '',
  state: '',
  latitude: '',
  longitude: '',
  openTime: '09:00',
  closeTime: '17:00',
  days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  pocFirstName: '',
  pocLastName: '',
  pocName: '',
  pocPhone: '',
  pocEmail: '',
})


// ---------- Add / edit one site ----------
function SiteModal({ initial, kindLabel, partyPoc, onClose, onSave }) {
  // Older sites only have an address — fill every other field with its default so the form can open them.
  const [s, setS] = useState(() => {
    if (!initial) return blankSite()
    const parts = initial.pocFirstName != null || initial.pocLastName != null ? {} : (({ firstName, lastName }) => ({ pocFirstName: firstName, pocLastName: lastName }))(splitName(initial.pocName ?? ''))
    return { ...blankSite(), ...initial, siteType: initial.siteType ?? guessSiteType(initial, partyPoc?.party ?? {}), ...parts }
  })
  const [looked, setLooked] = useState(!!initial?.city) // city/state came from a pincode lookup
  const [same, setSame] = useState(false) // site POC = the consignor / consignee POC
  const set = (patch) => setS((x) => ({ ...x, ...patch }))
  const setPocPart = (field, value) =>
    setS((x) => {
      const next = { ...x, [field]: value }
      next.pocName = joinName(next.pocFirstName, next.pocLastName)
      return next
    })
  function toggleSame(on) {
    setSame(on)
    if (on) set({ pocFirstName: partyPoc.first, pocLastName: partyPoc.last, pocName: joinName(partyPoc.first, partyPoc.last), pocPhone: partyPoc.phone, pocEmail: partyPoc.email })
  }

  function onPincode(pin) {
    set({ pincode: pin, ...(pin.length === 6 ? {} : { city: '', state: '', locality: '' }) })
    if (pin.length !== 6) return setLooked(false)
    lookupPincode(pin).then((res) => {
      setS((x) => (x.pincode === pin ? { ...x, city: res?.city ?? '', state: res?.state ?? '' } : x))
      setLooked(!!res)
    })
  }
  const pincodeReady = s.pincode.length === 6
  const pocOk = namePartOk(s.pocFirstName ?? '') && namePartOk(s.pocLastName ?? '') && (s.pocPhone ?? '').length === 10 && (s.pocEmail ?? '').trim()
  const valid = s.address.trim() && pincodeReady && s.locality.trim() && s.city.trim() && s.state.trim() && pocOk

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-soft">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <h3 className="text-sm font-semibold text-slate-900">{initial ? 'Edit Site' : 'Add Site'}</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        {/* Two columns so the whole form fits without scrolling: where it is (left) / how to reach it (right). */}
        <div className="grid gap-x-8 gap-y-4 overflow-y-auto px-5 py-4 md:grid-cols-2">
          <div className="space-y-3">
            <div className="grid grid-cols-4 gap-2">
              {SITE_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => set({ siteType: t, label: t })}
                  className={`flex flex-col items-center gap-0.5 rounded-xl border px-1 py-2 transition-colors ${
                    s.siteType === t ? 'border-brand-orange bg-orange-50 text-slate-900 shadow-soft' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-800'
                  }`}
                >
                  <span className="text-xl leading-none" aria-hidden="true">{SITE_ICON[t]}</span>
                  <span className="text-xs font-medium">{t}</span>
                </button>
              ))}
            </div>
            <Field label="Address" required>
              <input className={input} value={s.address} onChange={(e) => set({ address: e.target.value })} placeholder="Building, street, area" />
            </Field>
            <Field label="Landmark">
              <input className={input} value={s.landmark} onChange={(e) => set({ landmark: e.target.value })} placeholder="Nearby post office, market, hospital" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Pincode" required>
                <input className={input} inputMode="numeric" value={s.pincode} onChange={(e) => onPincode(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="560066" />
              </Field>
              <Field label="Locality" required>
                <input className={input} value={s.locality} disabled={!pincodeReady} onChange={(e) => set({ locality: e.target.value })} placeholder={pincodeReady ? 'Locality / area' : 'Pincode first'} />
              </Field>
              <Field label="City" required>
                <input className={input} value={s.city} readOnly={looked} disabled={!pincodeReady} onChange={(e) => set({ city: e.target.value })} placeholder="From pincode" />
              </Field>
              <Field label="State" required>
                <input className={input} value={s.state} readOnly={looked} disabled={!pincodeReady} onChange={(e) => set({ state: e.target.value })} placeholder="From pincode" />
              </Field>
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <div className={sectionCls}>Site Lat Long</div>
              <div className="mt-1.5 grid grid-cols-2 gap-3">
                <input className={input} inputMode="decimal" value={s.latitude} onChange={(e) => set({ latitude: e.target.value })} placeholder="Latitude  12.9698" aria-label="Latitude" />
                <input className={input} inputMode="decimal" value={s.longitude} onChange={(e) => set({ longitude: e.target.value })} placeholder="Longitude  77.7500" aria-label="Longitude" />
              </div>
            </div>

            <div>
              <div className={sectionCls}>Operating window</div>
              <div className="mt-1.5 grid grid-cols-2 gap-3">
                <input type="time" className={input} value={s.openTime} onChange={(e) => set({ openTime: e.target.value })} aria-label="Opens" />
                <input type="time" className={input} value={s.closeTime} onChange={(e) => set({ closeTime: e.target.value })} aria-label="Closes" />
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {DAYS.map((d) => {
                  const on = s.days.includes(d)
                  return (
                    <button
                      key={d}
                      type="button"
                      onClick={() => set({ days: on ? s.days.filter((x) => x !== d) : [...s.days, d] })}
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${on ? 'bg-orange-50 text-brand-orange-dark ring-1 ring-brand-orange/40' : 'text-slate-400 ring-1 ring-slate-200 hover:text-slate-700'}`}
                    >
                      {d}
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className={sectionCls}>POC of site <span className="text-brand-orange-dark">*</span></div>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-slate-600">
                  <input
                    type="checkbox"
                    checked={same}
                    disabled={!partyPoc.first || !partyPoc.phone || !partyPoc.email}
                    title={`Fill the ${kindLabel} POC first`}
                    onChange={(e) => toggleSame(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-brand-orange disabled:cursor-not-allowed disabled:opacity-40"
                  />
                  Same as {kindLabel} POC
                </label>
              </div>
              <div className="mt-1.5 space-y-3">
                <PersonNameFields
                  label="Name"
                  first={s.pocFirstName ?? ''}
                  last={s.pocLastName ?? ''}
                  onFirst={(v) => setPocPart('pocFirstName', v)}
                  onLast={(v) => setPocPart('pocLastName', v)}
                  disabled={same}
                  labelClassName="sr-only"
                  inputClassName={input}
                />
                <div className="grid grid-cols-2 gap-3">
                  <div className={same ? 'pointer-events-none opacity-60' : ''}>
                    <Phone value={s.pocPhone ?? ''} onChange={(v) => set({ pocPhone: v })} />
                  </div>
                  <input type="email" className={input} disabled={same} value={s.pocEmail ?? ''} onChange={(e) => set({ pocEmail: e.target.value })} placeholder="Email" aria-label="Site POC email" />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">
          <button type="button" onClick={onClose} className={btnSecondary}>Cancel</button>
          <button type="button" disabled={!valid} onClick={() => onSave(s)} className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-50`}>
            Save
          </button>
        </div>
      </div>
    </div>
  )
}

// ---------- The consignor / consignee form ----------
export default function PartyFormModal({ kind, companyDefault = '', initial, onClose, onSave }) {
  const isConsignor = kind === 'consignor'
  const label = isConsignor ? 'Consignor' : 'Consignee'
  const editMode = !!initial

  const [form, setForm] = useState(() => {
    if (!initial) return { partyName: '', company: companyDefault, pocName: '', pocFirstName: '', pocLastName: '', pocPhone: '', pocEmail: '', clientIds: [], sites: [] }
    const parts =
      initial.pocFirstName != null || initial.pocLastName != null
        ? { pocFirstName: initial.pocFirstName ?? '', pocLastName: initial.pocLastName ?? '' }
        : (({ firstName, lastName }) => ({ pocFirstName: firstName, pocLastName: lastName }))(splitName(initial.pocName ?? ''))
    return { ...initial, ...parts, sites: initial.sites.map((x) => ({ ...x })) }
  })
  const [siteEditor, setSiteEditor] = useState(null) // null | 'new' | site
  const [suggestOpen, setSuggestOpen] = useState(false)

  const set = (patch) => setForm((f) => ({ ...f, ...patch }))
  const setPocPart = (field, value) =>
    setForm((f) => {
      const next = { ...f, [field]: value }
      next.pocName = joinName(next.pocFirstName, next.pocLastName)
      return next
    })

  // Existing catalog entries (master) that match what's typed — picking one fills the form.
  const catalog = useMemo(() => (isConsignor ? getAllConsignors() : getAllConsignees()), [isConsignor])
  const suggestions = useMemo(() => {
    const q = form.partyName.trim().toLowerCase()
    return q && !editMode ? catalog.filter((p) => p.partyName.toLowerCase().includes(q)).slice(0, 5) : []
  }, [catalog, form.partyName, editMode])
  function pickCatalog(p) {
    const parts = splitName(p.pocName ?? '')
    setForm((f) => ({
      ...f,
      partyName: p.partyName,
      company: p.company || f.company,
      pocName: p.pocName ?? '',
      pocFirstName: p.pocFirstName ?? parts.firstName,
      pocLastName: p.pocLastName ?? parts.lastName,
      pocPhone: p.pocPhone ?? '',
      pocEmail: p.pocEmail ?? '',
      sites: p.sites.map((x) => ({ ...blankSite(), ...x, id: `site-${Date.now()}-${siteSeq++}` })),
    }))
    setSuggestOpen(false)
  }

  function saveSite(site) {
    setForm((f) => ({ ...f, sites: f.sites.some((x) => x.id === site.id) ? f.sites.map((x) => (x.id === site.id ? site : x)) : [...f.sites, site] }))
    setSiteEditor(null)
  }

  const valid =
    form.partyName.trim() && namePartOk(form.pocFirstName) && namePartOk(form.pocLastName) && form.pocPhone.length === 10 && form.pocEmail.trim() && form.sites.length > 0

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-soft">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-slate-900">{editMode ? `Edit ${label}` : `Add ${label}`}</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-5 py-4">
          <div className="relative">
            <Field label={`${label} Name`} required>
              <input
                className={input}
                value={form.partyName}
                onChange={(e) => {
                  set({ partyName: e.target.value })
                  setSuggestOpen(true)
                }}
                onFocus={() => setSuggestOpen(true)}
                onBlur={() => setTimeout(() => setSuggestOpen(false), 120)}
                placeholder={`Search an existing ${label.toLowerCase()} or type a new name`}
              />
            </Field>
            {suggestOpen && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-[58px] z-10 rounded-xl bg-white p-1 shadow-lg ring-1 ring-slate-200">
                {suggestions.map((p) => (
                  <button key={p.id} type="button" onMouseDown={() => pickCatalog(p)} className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50">
                    <span className="font-medium text-slate-800">{p.partyName}</span>
                    <span className="text-xs text-slate-400">{p.sites.length} {p.sites.length === 1 ? 'site' : 'sites'}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 pt-4">
            <div className={sectionCls}>{label} POC</div>
            <div className="mt-3 space-y-4">
              <PersonNameFields
                label="Name"
                first={form.pocFirstName}
                last={form.pocLastName}
                onFirst={(v) => setPocPart('pocFirstName', v)}
                onLast={(v) => setPocPart('pocLastName', v)}
                labelClassName={labelCls}
                inputClassName={input}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Phone" required>
                  <Phone value={form.pocPhone} onChange={(v) => set({ pocPhone: v })} />
                </Field>
                <Field label="Email" required>
                  <input type="email" className={input} value={form.pocEmail} onChange={(e) => set({ pocEmail: e.target.value })} placeholder="name@company.in" />
                </Field>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-4">
            <div className="flex items-center justify-between">
              <div className={sectionCls}>
                Sites <span className="text-brand-orange-dark">*</span>
                {form.sites.length > 0 && <span className="ml-1.5 font-normal normal-case tracking-normal text-slate-400">{form.sites.length}</span>}
              </div>
              {form.sites.length > 0 && (
                <button type="button" onClick={() => setSiteEditor('new')} className="inline-flex items-center gap-1 text-sm font-medium text-brand-orange-dark hover:underline">
                  <Icon name="plus" className="h-3.5 w-3.5" />
                  Add site
                </button>
              )}
            </div>
            {form.sites.length === 0 ? (
              <div className="mt-3 flex flex-col items-center rounded-xl border border-dashed border-slate-300 px-4 py-6 text-center">
                <div className="text-sm font-medium text-slate-700">No sites yet</div>
                <div className="mt-0.5 text-xs text-slate-400">Add at least one warehouse, factory or store.</div>
                <button type="button" onClick={() => setSiteEditor('new')} className={`${btnPrimary} mt-3 !py-2`}>
                  <Icon name="plus" className="h-4 w-4" />
                  Add site
                </button>
              </div>
            ) : (
              <div className="mt-3 divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
                {form.sites.map((st) => (
                  <div key={st.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <div className="min-w-0 truncate text-sm">
                      <span className="font-semibold text-slate-900">{st.siteType ?? guessSiteType(st, form)}</span>
                      <span className="text-slate-300"> · </span>
                      <span className="text-slate-700">{st.city}</span>
                      <span className="text-slate-300"> · </span>
                      <span className="tabular-nums text-slate-700">{st.pincode}</span>
                      <span className="text-slate-300"> · </span>
                      <span className="text-slate-500">{st.pocName || '—'}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-3 text-sm font-medium">
                      <button type="button" onClick={() => setSiteEditor(st)} className="text-brand-orange-dark hover:underline">Edit</button>
                      <button type="button" onClick={() => setForm((f) => ({ ...f, sites: f.sites.filter((x) => x.id !== st.id) }))} className="text-slate-400 hover:text-rose-500">Remove</button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">
          <button type="button" onClick={onClose} className={btnSecondary}>Cancel</button>
          <button type="button" disabled={!valid} onClick={() => onSave(form)} className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-50`}>
            {editMode ? 'Save Changes' : `Save ${label}`}
          </button>
        </div>
      </div>

      {siteEditor && <SiteModal
          initial={siteEditor === 'new' ? null : siteEditor}
          kindLabel={label}
          partyPoc={{ first: form.pocFirstName, last: form.pocLastName, phone: form.pocPhone, email: form.pocEmail, party: form }}
          onClose={() => setSiteEditor(null)} onSave={saveSite} />}
    </div>
  )
}
