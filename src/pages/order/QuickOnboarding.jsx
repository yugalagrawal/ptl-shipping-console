import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import BackButton from '../../components/BackButton.jsx'
import Icon from '../../components/Icon.jsx'
import PersonNameFields from '../../components/PersonNameFields.jsx'
import { ClientTile, SearchBox, Empty } from '../../components/clientList.jsx'
import { card, btnPrimary, btnSecondary } from '../../components/ui.js'
import { ACTIVE_CLIENTS_SEED, createQuickClient, QUICK_CLIENT_STATUS } from '../../data/clients.js'
import { addPickupAddressForClient } from '../../data/orders.js'
import { INDIAN_STATES, lookupPincode } from '../../data/geo.js'
import { joinName } from '../../utils/personName.js'

const LABEL = 'mb-1.5 flex items-center gap-1 text-xs font-medium text-slate-600'
const INPUT =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 transition-colors focus:border-brand-orange focus:outline focus:outline-2 focus:outline-brand-orange/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400'

function Field({ label, required, hint, className = '', ...props }) {
  return (
    <label className={`block ${className}`}>
      <span className={LABEL}>
        {label}
        {required && <span className="text-brand-orange-dark">*</span>}
      </span>
      <input {...props} className={INPUT} />
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  )
}

const empty = { name: '', first: '', last: '', phone: '', email: '', address: '', pincode: '', city: '', state: '' }
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

// Pickup Module > Quick Onboarding — the minimum details to book a pickup hand
// to hand for a Retail customer who isn't onboarded (or is on a trial). The
// client is flagged "Full onboarding pending" until it goes through the normal
// Client Onboarding.
export default function QuickOnboarding() {
  const navigate = useNavigate()
  const [f, setF] = useState(empty)
  const [, setTick] = useState(0)
  const [query, setQuery] = useState('')
  const [saved, setSaved] = useState(null)
  const set = (patch) => setF((x) => ({ ...x, ...patch }))

  // Pincode drives city + state, same lookup as the rest of the app.
  useEffect(() => {
    if (f.pincode.length !== 6) return
    let live = true
    lookupPincode(f.pincode).then((r) => {
      if (live && r) setF((x) => (x.pincode === f.pincode ? { ...x, city: r.city, state: r.state } : x))
    })
    return () => {
      live = false
    }
  }, [f.pincode])

  const nameTaken = ACTIVE_CLIENTS_SEED.some((c) => c.name.trim().toLowerCase() === f.name.trim().toLowerCase())
  const valid =
    f.name.trim() &&
    !nameTaken &&
    f.first.trim() &&
    f.last.trim() &&
    /^\d{10}$/.test(f.phone) &&
    (!f.email.trim() || EMAIL.test(f.email.trim())) &&
    f.address.trim() &&
    /^\d{6}$/.test(f.pincode) &&
    f.city.trim() &&
    f.state

  const quickClients = useMemo(() => {
    const q = query.trim().toLowerCase()
    return ACTIVE_CLIENTS_SEED.filter((c) => c.quick && (!q || c.name.toLowerCase().includes(q) || (c.city ?? '').toLowerCase().includes(q)))
  }, [query, saved]) // eslint-disable-line react-hooks/exhaustive-deps

  function create(thenBook) {
    const pocName = joinName(f.first, f.last)
    const client = createQuickClient({
      name: f.name.trim(), pocName, phone: f.phone, email: f.email.trim(), address: f.address.trim(), pincode: f.pincode, city: f.city.trim(), state: f.state,
    })
    // The shop itself is the consignor and its address the one pickup site, so
    // Create Pickup works for this client straight away.
    addPickupAddressForClient(client.id, {
      name: f.name.trim(),
      company: f.name.trim(),
      pocName,
      pocFirstName: f.first,
      pocLastName: f.last,
      phone: f.phone,
      pocPhone: f.phone,
      email: f.email.trim(),
      pocEmail: f.email.trim(),
      address: f.address.trim(),
      pincode: f.pincode,
      city: f.city.trim(),
      state: f.state,
      siteType: 'Store',
      verified: true,
    })
    setF(empty)
    setSaved(client)
    setTick((t) => t + 1)
    if (thenBook) navigate('/order-module/create-order', { state: { clientId: client.id } })
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-10">
      <div>
        <BackButton />
        <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Quick Onboarding</h1>
        <p className="mt-0.5 text-xs text-slate-500">Minimum details to book a pickup right away for a retail customer who isn't onboarded yet.</p>
      </div>

      <div className="flex gap-3 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-100">
        <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div className="text-sm text-amber-800">
          <span className="font-semibold">Not recommended unless required.</span> Use this for customers who are not onboarded or want to try us for some time. They are
          flagged <span className="font-semibold">{QUICK_CLIENT_STATUS}</span> and must go through full Client Onboarding once the trial is over or they want to contract with us.
          <p className="mt-1.5 font-semibold">Need full onboarding within 45 days of first pickup creation</p>
        </div>
      </div>

      {saved && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5">
          <div className="text-sm text-emerald-800">
            <span className="font-semibold">{saved.name}</span> added as a quick-onboarded client — ready for pickups.
          </div>
          <Link to="/order-module/create-order" state={{ clientId: saved.id }} className="text-sm font-medium text-emerald-700 hover:underline">
            Book a pickup
          </Link>
        </div>
      )}

      <div className={card}>
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Customer details</h2>
            <p className="mt-0.5 text-xs text-slate-400">The shop is added as the consignor, with this address as its pickup site.</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
            <Icon name="user" className="h-3.5 w-3.5" />
            Retail
          </span>
        </div>
        <div className="grid gap-x-4 gap-y-4 p-6 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <Field
              label="Customer / shop name"
              required
              value={f.name}
              onChange={(e) => set({ name: e.target.value })}
              placeholder="e.g. Sharma Gift Corner"
              hint={nameTaken ? 'A client with this name already exists.' : undefined}
            />
          </div>
          <PersonNameFields
            className="sm:col-span-2"
            label="Contact person"
            first={f.first}
            last={f.last}
            onFirst={(v) => set({ first: v })}
            onLast={(v) => set({ last: v })}
            labelClassName={LABEL}
            inputClassName={INPUT}
          />
          <Field label="Mobile" required inputMode="numeric" value={f.phone} onChange={(e) => set({ phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} placeholder="10-digit number" />
          <Field label="Email" type="email" value={f.email} onChange={(e) => set({ email: e.target.value })} placeholder="Optional" />
          <div className="sm:col-span-2">
            <Field label="Pickup address" required value={f.address} onChange={(e) => set({ address: e.target.value })} placeholder="Shop no., street, area" />
          </div>
          <Field label="Pincode" required inputMode="numeric" value={f.pincode} onChange={(e) => set({ pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })} placeholder="6 digits" />
          <Field label="City" required value={f.city} onChange={(e) => set({ city: e.target.value })} />
          <label className="block">
            <span className={LABEL}>
              State<span className="text-brand-orange-dark">*</span>
            </span>
            <div className="relative">
              <select value={f.state} onChange={(e) => set({ state: e.target.value })} className={`${INPUT} appearance-none pr-9 ${f.state ? '' : 'text-slate-400'}`}>
                <option value="" disabled>
                  Select state
                </option>
                {INDIAN_STATES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <Icon name="chevron" className="pointer-events-none absolute right-3.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            </div>
          </label>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-4">
          <p className="text-xs text-slate-400">Everything else (KYC, billing, pricing) is collected later in full onboarding.</p>
          <div className="flex gap-3">
            <button type="button" disabled={!valid} onClick={() => create(false)} className={`${btnSecondary} disabled:cursor-not-allowed disabled:opacity-50`}>
              Create client
            </button>
            <button
              type="button"
              disabled={!valid}
              onClick={() => create(true)}
              className={`${btnPrimary} disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:hover:bg-slate-200`}
            >
              Create & book pickup
            </button>
          </div>
        </div>
      </div>

      <div className={`overflow-hidden ${card}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Quick-onboarded clients</h2>
            <p className="mt-0.5 text-xs text-slate-400">Each needs full onboarding once the trial ends or they decide to contract.</p>
          </div>
          <SearchBox value={query} onChange={setQuery} placeholder="Search by name or city…" />
        </div>
        {quickClients.length === 0 ? (
          <Empty title={query ? `No matches for "${query}"` : 'No quick-onboarded clients yet'} hint={query ? undefined : 'Clients you add above will be listed here.'} />
        ) : (
          <div className="divide-y divide-slate-100">
            {quickClients.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center gap-4 px-6 py-4">
                <ClientTile name={c.name} />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-medium text-slate-900">{c.name}</div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {c.quickContact?.pocName} · {c.quickContact?.phone} · {c.city}, {c.state}
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">Quick onboarded · {c.quickStatus}</span>
                <div className="flex shrink-0 gap-2">
                  <Link to="/order-module/create-order" state={{ clientId: c.id }} className={`${btnSecondary} !px-3 !py-1.5 text-xs`}>
                    Book pickup
                  </Link>
                  <Link to="/client-module/onboarding/new" className={`${btnPrimary} !px-3 !py-1.5 text-xs`}>
                    Start full onboarding
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
