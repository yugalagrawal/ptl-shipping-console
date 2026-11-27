import BackButton from '../../components/BackButton.jsx'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { card, btnPrimary } from '../../components/ui.js'
import {
  PARCELS_SEED, DELIVERY_STATUS, DELIVERY_STATUS_LABEL, DELIVERY_STATUS_BADGE, DELIVERY_TYPE, DELIVERY_TYPE_LABEL,
  saveDeliveryRequest, todayDate,
} from '../../data/deliveries.js'
import { fmtDay, fmtWhen } from './deliveryFormat.js'

const SLOTS = ['09:00–11:00', '11:00–13:00', '13:00–15:00', '15:00–17:00', '17:00–19:00']
const TYPE_NOTE = {
  [DELIVERY_TYPE.STANDARD]: 'Goes out on the next suitable run sheet.',
  [DELIVERY_TYPE.APPOINTMENT]: 'Consignee has agreed a time slot; the run is planned around it.',
  [DELIVERY_TYPE.PRIORITY]: 'Packed first on the next run sheet.',
  [DELIVERY_TYPE.REATTEMPT]: 'Another try after a failed attempt.',
}
const input = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40 disabled:bg-slate-50 disabled:text-slate-400'
const label = 'mb-1 block text-xs font-medium text-slate-600'

// Only parcels that reached their destination Mini Hub and can still be planned:
// waiting at the hub, or failed once and waiting for a decision (re-attempt).
const eligible = () => PARCELS_SEED.filter((p) => p.status === DELIVERY_STATUS.AT_HUB || p.status === DELIVERY_STATUS.EXCEPTION)

function Fact({ k, v, wide }) {
  return (
    <div className={wide ? 'col-span-2 sm:col-span-4' : ''}>
      <div className="text-xs text-slate-400">{k}</div>
      <div className="mt-0.5 text-sm font-medium text-slate-800">{v}</div>
    </div>
  )
}

export default function CreateDeliveryRequest() {
  const [search, setSearch] = useState('')
  const [open, setOpen] = useState(false)
  const [parcelId, setParcelId] = useState(null)
  const [form, setForm] = useState(null)
  const [saved, setSaved] = useState(null)

  const parcel = parcelId ? PARCELS_SEED.find((p) => p.id === parcelId) : null
  const matches = useMemo(() => {
    const q = search.trim().toLowerCase()
    return eligible()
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
      phone: p.consignee.phone,
      instructions: p.instructions || '',
    })
  }
  const set = (patch) => setForm((f) => ({ ...f, ...patch }))

  const isRe = parcel?.status === DELIVERY_STATUS.EXCEPTION
  const needsSlot = form?.type === DELIVERY_TYPE.APPOINTMENT
  const valid = parcel && form && form.phone.length === 10 && form.date && (!needsSlot || form.slot)

  function submit() {
    saveDeliveryRequest(parcel.id, {
      type: form.type,
      scheduledDate: form.date,
      scheduledTime: needsSlot ? form.slot : '',
      consignee: { phone: form.phone },
      cod: parcel.cod,
      instructions: form.instructions.trim(),
    })
    setSaved({ id: parcel.id, hub: parcel.hubName })
    setParcelId(null)
    setForm(null)
    setSearch('')
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <BackButton />
        <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Create Delivery Order</h1>
        <p className="mt-0.5 text-xs text-slate-500">Manually raise a delivery order for a parcel that has reached its destination Mini Hub.</p>
      </div>

      {saved && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5">
          <div className="text-sm text-emerald-800"><span className="font-semibold">{saved.id}</span> is booked at {saved.hub} and waiting for the next run sheet.</div>
          <div className="flex gap-4 text-sm font-medium">
            <Link to="/delivery-module/drs" className="text-emerald-700 hover:underline">Go to DRS</Link>
            <Link to="/delivery-module/dashboard" className="text-emerald-700 hover:underline">Delivery Dashboard</Link>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className={`space-y-5 p-6 ${card}`}>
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
                placeholder="Search a docket at a Mini Hub: docket, consignee, client, pincode"
              />
            </div>
            {open && matches.length > 0 && (
              <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-72 overflow-y-auto rounded-xl bg-white p-1 shadow-lg ring-1 ring-slate-200">
                {matches.map((p) => (
                  <button key={p.id} type="button" onMouseDown={() => pick(p)} className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50">
                    <span className="min-w-0">
                      <span className="font-medium text-slate-800">{p.id}</span>
                      <span className="ml-2 text-xs text-slate-400">{p.clientName} · {p.consignee.name} · {p.hubName}</span>
                    </span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${DELIVERY_STATUS_BADGE[p.status]}`}>{DELIVERY_STATUS_LABEL[p.status]}</span>
                  </button>
                ))}
              </div>
            )}
            {!parcel && <p className="mt-1.5 text-xs text-slate-400">Only dockets already in the system and at their destination Mini Hub can be picked.</p>}
          </div>

          {parcel && form && (
            <>
              {isRe && parcel.exception && (
                <div className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700 ring-1 ring-red-100">Last attempt failed: {parcel.exception.reason}</div>
              )}

              <div className="grid grid-cols-2 gap-x-6 gap-y-3 rounded-xl bg-slate-50 px-4 py-3.5 sm:grid-cols-4">
                <Fact k="Client" v={parcel.clientName} />
                <Fact k="Mini Hub" v={parcel.hubName} />
                <Fact k="Boxes · Weight" v={`${parcel.boxes} · ${parcel.weightKg} kg`} />
                <Fact k="Reached hub" v={fmtWhen(parcel.reachedHubAt)} />
                <Fact k="Consignee" v={parcel.consignee.name + (parcel.consignee.contact ? ` · ${parcel.consignee.contact}` : '')} />
                <Fact k="COD to collect" v={parcel.cod ? `₹${parcel.cod.toLocaleString('en-IN')}` : 'None'} />
                <Fact k="Pincode" v={`${parcel.consignee.pincode} · ${parcel.consignee.city}`} />
                <Fact k="Status" v={DELIVERY_STATUS_LABEL[parcel.status]} />
                <Fact wide k="Delivery address" v={parcel.consignee.address} />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className={label}>Delivery type</span>
                  <select value={form.type} onChange={(e) => set({ type: e.target.value, slot: e.target.value === DELIVERY_TYPE.APPOINTMENT ? form.slot : '' })} disabled={isRe} className={input}>
                    {Object.values(DELIVERY_TYPE).filter((t) => isRe || t !== DELIVERY_TYPE.REATTEMPT).map((t) => <option key={t} value={t}>{DELIVERY_TYPE_LABEL[t]}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className={label}>Delivery date <span className="text-brand-orange-dark">*</span></span>
                  <input type="date" min={todayDate()} value={form.date} onChange={(e) => set({ date: e.target.value })} className={input} />
                </label>
                <label className="block">
                  <span className={label}>Time slot {needsSlot && <span className="text-brand-orange-dark">*</span>}</span>
                  <select value={form.slot} onChange={(e) => set({ slot: e.target.value })} disabled={!needsSlot} className={input}>
                    <option value="">{needsSlot ? 'Choose a slot' : 'Any time'}</option>
                    {SLOTS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className={label}>Consignee phone <span className="text-brand-orange-dark">*</span></span>
                  <div className="flex items-center rounded-lg border border-slate-200 bg-white focus-within:outline focus-within:outline-2 focus-within:outline-brand-orange/40">
                    <span className="border-r border-slate-200 px-3 text-sm text-slate-600">+91</span>
                    <input inputMode="numeric" value={form.phone} onChange={(e) => set({ phone: e.target.value.replace(/\D/g, '').slice(0, 10) })} className="w-full rounded-r-lg border-0 bg-transparent px-3 py-2 text-sm focus:outline-none" />
                  </div>
                </label>
                <label className="block sm:col-span-2">
                  <span className={label}>Instructions for the captain</span>
                  <input value={form.instructions} onChange={(e) => set({ instructions: e.target.value })} placeholder="e.g. Call before reaching, deliver at security desk" className={input} />
                </label>
              </div>
              <p className="text-xs text-slate-400">{TYPE_NOTE[form.type]}</p>

              <div className="flex justify-end">
                <button type="button" disabled={!valid} onClick={submit} className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-50`}>
                  Create Delivery Order
                </button>
              </div>
            </>
          )}
        </div>

        <aside className={`h-fit space-y-4 p-5 ${card}`}>
          <div className="text-sm font-semibold text-slate-900">Order summary</div>
          {parcel && form ? (
            <dl className="space-y-3 text-sm">
              {[
                ['Docket', parcel.id],
                ['Deliver from', parcel.hubName],
                ['Type', DELIVERY_TYPE_LABEL[form.type]],
                ['When', `${fmtDay(form.date)}${needsSlot && form.slot ? `, ${form.slot}` : ''}`],
                ['Attempt', `#${(parcel.attempts ?? 0) + 1}`],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3"><dt className="text-slate-400">{k}</dt><dd className="text-right font-medium text-slate-800">{v}</dd></div>
              ))}
            </dl>
          ) : (
            <p className="text-xs text-slate-400">Pick a docket to see its delivery order.</p>
          )}
          <div className="border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-500">
            Most delivery orders are created automatically when a parcel reaches its Mini Hub, and are grouped into run sheets in <Link to="/delivery-module/drs" className="font-medium text-brand-orange-dark hover:underline">DRS</Link>. Use this form only for a manual order.
          </div>
        </aside>
      </div>
    </div>
  )
}
