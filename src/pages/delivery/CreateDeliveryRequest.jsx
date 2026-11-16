import BackButton from '../../components/BackButton.jsx'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { card, btnPrimary } from '../../components/ui.js'
import {
  PARCELS_SEED, DELIVERY_STATUS, DELIVERY_STATUS_LABEL, DELIVERY_STATUS_BADGE, DELIVERY_TYPE, DELIVERY_TYPE_LABEL,
  saveDeliveryRequest, todayDate,
} from '../../data/deliveries.js'
import { fmtDay } from './deliveryFormat.js'

const SLOTS = ['09:00–11:00', '11:00–13:00', '13:00–15:00', '15:00–17:00', '17:00–19:00']
const TYPE_NOTE = {
  [DELIVERY_TYPE.STANDARD]: 'Delivered on the next suitable run.',
  [DELIVERY_TYPE.APPOINTMENT]: 'Consignee has agreed a time slot — the run is planned around it.',
  [DELIVERY_TYPE.PRIORITY]: 'Packed first on the next run sheet.',
  [DELIVERY_TYPE.REATTEMPT]: 'Another try after a failed attempt.',
}
const input = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40'
const label = 'mb-1 block text-xs text-slate-400'

function Card({ title, children }) {
  return (
    <section className={card}>
      <div className="border-b border-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-900">{title}</div>
      <div className="px-5 py-4">{children}</div>
    </section>
  )
}

// Only parcels that can still be planned: waiting at the hub, or failed and waiting for a decision.
const plannable = () => PARCELS_SEED.filter((p) => p.status === DELIVERY_STATUS.AT_HUB || p.status === DELIVERY_STATUS.EXCEPTION)

export default function CreateDeliveryRequest() {
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [parcelId, setParcelId] = useState(null)
  const [form, setForm] = useState(null)
  const [saved, setSaved] = useState(null)

  const parcel = parcelId ? PARCELS_SEED.find((p) => p.id === parcelId) : null
  const matches = useMemo(() => {
    const q = search.trim().toLowerCase()
    return plannable()
      .filter((p) => !q || [p.id, p.clientName, p.consignee.name, p.consignee.pincode, p.hubName].join(' ').toLowerCase().includes(q))
      .slice(0, 8)
  }, [search])

  function pick(p) {
    setParcelId(p.id)
    setSearch(p.id)
    setOpen(false)
    setSaved(null)
    setForm({
      type: p.status === DELIVERY_STATUS.EXCEPTION ? DELIVERY_TYPE.REATTEMPT : p.type,
      date: p.scheduledDate < todayDate() ? todayDate() : p.scheduledDate,
      slot: p.scheduledTime || '',
      name: p.consignee.name,
      contact: p.consignee.contact || '',
      phone: p.consignee.phone,
      address: p.consignee.address,
      cod: p.cod ? String(p.cod) : '',
      instructions: p.instructions || '',
    })
  }
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  const needsSlot = form?.type === DELIVERY_TYPE.APPOINTMENT
  const valid = parcel && form && form.name.trim() && form.phone.length === 10 && form.address.trim() && form.date && (!needsSlot || form.slot)

  function submit() {
    saveDeliveryRequest(parcel.id, {
      type: form.type,
      scheduledDate: form.date,
      scheduledTime: needsSlot ? form.slot : '',
      consignee: { name: form.name.trim(), contact: form.contact.trim(), phone: form.phone, address: form.address.trim() },
      cod: form.cod,
      instructions: form.instructions.trim(),
    })
    setSaved(parcel.id)
    setParcelId(null)
    setForm(null)
    setSearch('')
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <BackButton />
        <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Create Delivery Request</h1>
        <p className="mt-0.5 text-xs text-slate-500">Book or change the last-mile delivery of a parcel waiting at a Mini Hub — appointment, priority or re-attempt.</p>
      </div>

      {saved && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5">
          <div className="text-sm text-emerald-800"><span className="font-semibold">{saved}</span> is booked and waiting for the next run sheet.</div>
          <div className="flex gap-4 text-sm font-medium">
            <Link to="/delivery-module/drs" className="text-emerald-700 hover:underline">Go to DRS</Link>
            <Link to="/delivery-module/dashboard" className="text-emerald-700 hover:underline">Delivery Dashboard</Link>
          </div>
        </div>
      )}

      <Card title="Parcel">
        <div className="relative">
          <label className={label}>Docket / AWB <span className="text-brand-orange-dark">*</span></label>
          <div className="relative">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className={`${input} pl-9`}
              value={search}
              onChange={(e) => { setSearch(e.target.value); setOpen(true); if (parcelId) { setParcelId(null); setForm(null) } }}
              onFocus={() => setOpen(true)}
              onBlur={() => setTimeout(() => setOpen(false), 150)}
              placeholder="Search a parcel waiting at a Mini Hub — docket, consignee, client, pincode"
            />
          </div>
          {open && matches.length > 0 && (
            <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-72 overflow-y-auto rounded-xl bg-white p-1 shadow-lg ring-1 ring-slate-200">
              {matches.map((p) => (
                <button key={p.id} type="button" onMouseDown={() => pick(p)} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50">
                  <span className="min-w-0">
                    <span className="font-medium text-slate-800">{p.id}</span>
                    <span className="ml-2 text-xs text-slate-400">{p.consignee.name} · {p.consignee.pincode} · {p.hubName}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${DELIVERY_STATUS_BADGE[p.status]}`}>{DELIVERY_STATUS_LABEL[p.status]}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {parcel ? (
          <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 rounded-xl bg-slate-50 px-4 py-3 sm:grid-cols-4">
            {[
              ['Client', parcel.clientName],
              ['Mini Hub', parcel.hubName],
              ['Boxes · Weight', `${parcel.boxes} · ${parcel.weightKg} kg`],
              ['Currently', `${DELIVERY_STATUS_LABEL[parcel.status]} · ${fmtDay(parcel.scheduledDate)}`],
            ].map(([k, v]) => (
              <div key={k}><div className="text-xs text-slate-400">{k}</div><div className="mt-0.5 text-sm font-medium text-slate-800">{v}</div></div>
            ))}
            {parcel.status === DELIVERY_STATUS.EXCEPTION && parcel.exception && (
              <div className="col-span-full text-xs font-medium text-red-600">Last attempt failed: {parcel.exception.reason}</div>
            )}
          </div>
        ) : (
          <p className="mt-3 text-xs text-slate-400">Parcels appear here once they reach their destination Mini Hub. Pick one to plan its delivery.</p>
        )}
      </Card>

      {form && (
        <>
          <Card title="Delivery">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {Object.values(DELIVERY_TYPE).map((t) => (
                <button key={t} type="button" onClick={() => set({ type: t })}
                  className={`rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${form.type === t ? 'border-brand-orange bg-orange-50 text-slate-900 shadow-soft' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-800'}`}>
                  {DELIVERY_TYPE_LABEL[t]}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-slate-400">{TYPE_NOTE[form.type]}</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <label className="block">
                <span className={label}>Delivery date <span className="text-brand-orange-dark">*</span></span>
                <input type="date" min={todayDate()} value={form.date} onChange={(e) => set({ date: e.target.value })} className={input} />
              </label>
              <label className="block">
                <span className={label}>Time slot {needsSlot && <span className="text-brand-orange-dark">*</span>}</span>
                <select value={form.slot} onChange={(e) => set({ slot: e.target.value })} disabled={!needsSlot} className={`${input} disabled:bg-slate-50 disabled:text-slate-400`}>
                  <option value="">{needsSlot ? 'Choose a slot' : 'Any time'}</option>
                  {SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </label>
              <label className="block">
                <span className={label}>COD to collect (₹)</span>
                <input inputMode="numeric" value={form.cod} onChange={(e) => set({ cod: e.target.value.replace(/\D/g, '') })} placeholder="0" className={input} />
              </label>
            </div>
          </Card>

          <Card title="Consignee">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className={label}>Name <span className="text-brand-orange-dark">*</span></span>
                <input value={form.name} onChange={(e) => set({ name: e.target.value })} className={input} />
              </label>
              <label className="block">
                <span className={label}>Contact person</span>
                <input value={form.contact} onChange={(e) => set({ contact: e.target.value })} className={input} />
              </label>
              <label className="block">
                <span className={label}>Phone <span className="text-brand-orange-dark">*</span></span>
                <div className="flex items-center rounded-lg border border-slate-200 bg-white focus-within:outline focus-within:outline-2 focus-within:outline-brand-orange/40">
                  <span className="border-r border-slate-200 px-3 text-sm text-slate-600">+91</span>
                  <input inputMode="numeric" value={form.phone} onChange={(e) => set({ phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} className="w-full rounded-r-lg border-0 bg-transparent px-3 py-2 text-sm focus:outline-none" />
                </div>
              </label>
              <div className="text-xs text-slate-400 sm:pt-6">{parcel.consignee.pincode} · {parcel.consignee.city}, {parcel.consignee.state}</div>
              <label className="block sm:col-span-2">
                <span className={label}>Delivery address <span className="text-brand-orange-dark">*</span></span>
                <input value={form.address} onChange={(e) => set({ address: e.target.value })} className={input} />
              </label>
              <label className="block sm:col-span-2">
                <span className={label}>Instructions for the captain</span>
                <input value={form.instructions} onChange={(e) => set({ instructions: e.target.value })} placeholder="e.g. Call before reaching, deliver at security desk" className={input} />
              </label>
            </div>
          </Card>

          <div className="flex justify-end">
            <button type="button" disabled={!valid} onClick={submit} className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-50`}>
              Save delivery request
            </button>
          </div>
        </>
      )}
    </div>
  )
}
