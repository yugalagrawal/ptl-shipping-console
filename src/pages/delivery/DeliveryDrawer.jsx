import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { btnPrimary, btnSecondary } from '../../components/ui.js'
import {
  DELIVERY_STATUS, DELIVERY_STATUS_LABEL, DELIVERY_STATUS_BADGE, DELIVERY_TYPE_LABEL, DRS_SEED, DELIVERY_FLEET,
  reattemptParcel, returnParcelToOrigin, offsetDate,
} from '../../data/deliveries.js'
import { fmtDay, fmtWhen } from './deliveryFormat.js'

const inputCls = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40'

function Section({ title, children }) {
  return (
    <section className="border-t border-slate-100 px-6 py-5">
      <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{title}</div>
      {children}
    </section>
  )
}

function KV({ k, v, tone }) {
  return (
    <div>
      <div className="text-xs text-slate-400">{k}</div>
      <div className={`mt-0.5 text-sm font-medium ${tone ?? 'text-slate-800'}`}>{v || '—'}</div>
    </div>
  )
}

// Happy path, with the exception branch replacing the last step when an attempt failed.
function Timeline({ parcel }) {
  const { status } = parcel
  const order = [DELIVERY_STATUS.AT_HUB, DELIVERY_STATUS.ASSIGNED, DELIVERY_STATUS.OUT, DELIVERY_STATUS.DELIVERED]
  const failed = status === DELIVERY_STATUS.EXCEPTION || status === DELIVERY_STATUS.RETURNING
  const steps = [
    { key: DELIVERY_STATUS.AT_HUB, label: 'Reached destination Mini Hub', when: fmtWhen(parcel.reachedHubAt) },
    { key: DELIVERY_STATUS.ASSIGNED, label: parcel.drsId ? `Assigned to ${parcel.drsId}` : 'Assigned to a DRS' },
    { key: DELIVERY_STATUS.OUT, label: 'Out for delivery' },
    failed
      ? { key: DELIVERY_STATUS.EXCEPTION, label: 'Delivery exception', when: parcel.exception ? fmtWhen(parcel.exception.at) : '', bad: true }
      : { key: DELIVERY_STATUS.DELIVERED, label: 'Delivered', when: parcel.pod ? fmtWhen(parcel.pod.at) : '' },
  ]
  const cur = failed ? 3 : Math.max(order.indexOf(status), 0)
  return (
    <ol>
      {steps.map((s, i) => {
        const done = i < cur
        const now = i === cur
        return (
          <li key={s.key} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className={`mt-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 ${s.bad ? 'border-red-500 bg-red-500' : done || (now && status === DELIVERY_STATUS.DELIVERED) ? 'border-emerald-500 bg-emerald-500' : now ? 'border-brand-orange bg-white' : 'border-slate-200 bg-white'}`}>
                {(s.bad || done || (now && status === DELIVERY_STATUS.DELIVERED)) && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                {now && !s.bad && status !== DELIVERY_STATUS.DELIVERED && <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />}
              </span>
              {i < steps.length - 1 && <span className={`h-6 w-0.5 ${done ? 'bg-emerald-400' : 'bg-slate-200'}`} />}
            </div>
            <div className={`pb-3 text-sm ${s.bad ? 'font-semibold text-red-600' : now ? 'font-semibold text-slate-900' : done ? 'text-slate-600' : 'text-slate-400'}`}>
              {s.label}
              {s.when && (done || now) && <div className="text-xs font-normal text-slate-400">{s.when}</div>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

// Right-hand detail panel for one parcel — where the dashboard's actions live
// (re-attempt / return for an exception).
export default function DeliveryDrawer({ parcel, onClose, onChanged }) {
  const [reDate, setReDate] = useState(offsetDate(1))
  const [reSlot, setReSlot] = useState('')
  const [reNote, setReNote] = useState('')

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const drs = parcel.drsId ? DRS_SEED.find((d) => d.id === parcel.drsId) : null
  const vehicle = drs ? DELIVERY_FLEET.find((v) => v.id === drs.vehicleId) : null
  const isException = parcel.status === DELIVERY_STATUS.EXCEPTION

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/30" onClick={onClose}>
      <aside className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 px-6 py-5">
          <div>
            <div className="text-lg font-semibold text-slate-900">{parcel.id}</div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${DELIVERY_STATUS_BADGE[parcel.status]}`}>{DELIVERY_STATUS_LABEL[parcel.status]}</span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">{DELIVERY_TYPE_LABEL[parcel.type]}</span>
              {parcel.attempts > 0 && <span className="text-xs text-slate-400">attempt {parcel.attempts}</span>}
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        {isException && parcel.exception && (
          <section className="mx-6 mb-5 rounded-xl border border-red-100 bg-red-50/60 px-4 py-3">
            <div className="text-sm font-semibold text-red-700">{parcel.exception.reason}</div>
            {parcel.exception.note && <div className="mt-0.5 text-xs text-red-600/80">{parcel.exception.note}</div>}
            <div className="mt-1 text-xs text-red-500/80">Marked by the captain · {fmtWhen(parcel.exception.at)}</div>
          </section>
        )}

        <Section title="Consignee">
          <div className="text-sm font-semibold text-slate-900">{parcel.consignee.name}</div>
          {parcel.consignee.contact && <div className="text-sm text-slate-600">{parcel.consignee.contact}</div>}
          <div className="mt-1 text-sm text-slate-600">{parcel.consignee.address}</div>
          <div className="text-sm text-slate-600">{parcel.consignee.city}, {parcel.consignee.state} {parcel.consignee.pincode}</div>
          <div className="mt-2 text-sm font-medium tabular-nums text-slate-800">+91 {parcel.consignee.phone}</div>
        </Section>

        <Section title="Shipment">
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <KV k="Client" v={parcel.clientName} />
            <KV k="Destination Mini Hub" v={parcel.hubName} />
            <KV k="Boxes" v={parcel.boxes} />
            <KV k="Weight" v={`${parcel.weightKg} kg`} />
            <KV k="COD to collect" v={parcel.cod ? `₹${parcel.cod.toLocaleString('en-IN')}` : 'No'} tone={parcel.cod ? 'text-amber-700' : undefined} />
            <KV k="Promised delivery" v={`${fmtDay(parcel.scheduledDate)}${parcel.scheduledTime ? ` · ${parcel.scheduledTime}` : ''}`} />
          </div>
          {parcel.instructions && <div className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">{parcel.instructions}</div>}
        </Section>

        {drs && (
          <Section title="Run sheet">
            <div className="grid grid-cols-2 gap-x-6 gap-y-4">
              <KV k="DRS" v={drs.id} />
              <KV k="Captain" v={drs.driverName} />
              <KV k="Vehicle" v={vehicle ? `${vehicle.regNo}` : drs.vehicleLabel} />
              <KV k="Captain phone" v={vehicle ? `+91 ${vehicle.driverPhone}` : ''} />
            </div>
          </Section>
        )}

        <Section title="Journey">
          <Timeline parcel={parcel} />
        </Section>

        {parcel.status === DELIVERY_STATUS.DELIVERED && parcel.pod && (
          <Section title="Proof of delivery">
            <div className="grid grid-cols-2 gap-x-6 gap-y-4">
              <KV k="Captured via" v={parcel.pod.mode} />
              <KV k="Received by" v={`${parcel.pod.receiver}${parcel.pod.relation ? ` (${parcel.pod.relation})` : ''}`} />
              <KV k="When" v={fmtWhen(parcel.pod.at)} />
              <KV k="Location check" v={parcel.pod.geoOk ? 'At the drop address' : 'Away from address'} tone={parcel.pod.geoOk ? 'text-emerald-700' : 'text-amber-700'} />
            </div>
            <Link to={`/delivery-module/pod?docket=${parcel.id}`} className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-brand-orange-dark hover:underline">
              View POD <Icon name="chevron" className="h-3.5 w-3.5 -rotate-90" />
            </Link>
          </Section>
        )}

        {parcel.status === DELIVERY_STATUS.DELIVERED && !parcel.pod && (
          <Section title="Proof of delivery">
            <p className="text-sm text-red-600">Delivered, but the captain has not uploaded a POD yet.</p>
            <Link to={`/delivery-module/pod?docket=${parcel.id}`} className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-brand-orange-dark hover:underline">
              Open in POD <Icon name="chevron" className="h-3.5 w-3.5 -rotate-90" />
            </Link>
          </Section>
        )}

        {isException && (
          <Section title="What next?">
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-400">Re-attempt on</span>
                  <input type="date" min={offsetDate(0)} value={reDate} onChange={(e) => setReDate(e.target.value)} className={inputCls} />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs text-slate-400">Slot (optional)</span>
                  <input value={reSlot} onChange={(e) => setReSlot(e.target.value)} placeholder="e.g. 11:00–13:00" className={inputCls} />
                </label>
              </div>
              <label className="block">
                <span className="mb-1 block text-xs text-slate-400">Note for the captain</span>
                <input value={reNote} onChange={(e) => setReNote(e.target.value)} placeholder="e.g. Consignee confirmed on call" className={inputCls} />
              </label>
              <div className="flex flex-wrap gap-2 pt-1">
                <button type="button" className={btnPrimary} onClick={() => { reattemptParcel(parcel.id, { date: reDate, slot: reSlot, note: reNote }); onChanged() }}>
                  Re-attempt delivery
                </button>
                <button type="button" className={btnSecondary} onClick={() => { returnParcelToOrigin(parcel.id); onChanged() }}>
                  Return to origin
                </button>
              </div>
              <p className="text-xs text-slate-400">Re-attempt puts the parcel back in Ready for delivery so the next DRS picks it up.</p>
            </div>
          </Section>
        )}
      </aside>
    </div>
  )
}
