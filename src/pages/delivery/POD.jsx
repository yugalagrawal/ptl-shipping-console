import BackButton from '../../components/BackButton.jsx'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { card } from '../../components/ui.js'
import MultiSelect from '../order/MultiSelect.jsx'
import { PARCELS_SEED, DELIVERY_STATUS, DRS_SEED, DELIVERY_FLEET, POD_MODES, todayDate, offsetDate } from '../../data/deliveries.js'
import { fmtWhen, fmtDay } from './deliveryFormat.js'

const delivered = () => PARCELS_SEED.filter((p) => p.status === DELIVERY_STATUS.DELIVERED && p.pod)
const captainOf = (p) => {
  const drs = DRS_SEED.find((d) => d.id === p.drsId)
  return drs?.driverName ?? '—'
}
const dayOf = (ms) => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const count = (rows, get) => {
  const m = new Map()
  rows.forEach((r) => { const k = get(r); if (k) m.set(k, (m.get(k) ?? 0) + 1) })
  return m
}
const opts = (m) => [...m.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0]))).map(([value, c]) => ({ value, label: String(value), count: c }))

const RANGES = [['any', 'All time'], ['today', 'Today'], ['yesterday', 'Yesterday'], ['last7', 'Last 7 days']]
const inRange = (p, range) => {
  if (range === 'any') return true
  const d = dayOf(p.pod.at)
  if (range === 'today') return d === todayDate()
  if (range === 'yesterday') return d === offsetDate(-1)
  return d >= offsetDate(-7)
}

const th = 'sticky top-0 z-10 whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500'
const td = 'px-3 py-3 text-[13px] text-slate-700'

function Kpi({ label, value, dot }) {
  return (
    <div className={`p-4 ${card}`}>
      <div className="flex items-center gap-2">
        <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
        <span className="text-xs font-medium text-slate-500">{label}</span>
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">{value}</div>
    </div>
  )
}

// A hand-drawn-looking signature, only to show what the captured signature will look like.
function SignaturePreview() {
  return (
    <svg viewBox="0 0 220 70" className="h-16 w-full" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-label="Signature">
      <path d="M10 48c10-26 18-34 22-26s-8 30 2 28 14-24 24-22-6 22 6 20 18-14 30-12c8 2 2 12 12 10 10-2 16-14 24-12M120 52c20-4 52-6 90-10" className="text-slate-700" />
    </svg>
  )
}

function PodDrawer({ parcel, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const { pod } = parcel
  const captain = DELIVERY_FLEET.find((v) => v.driverName === captainOf(parcel))
  const pending = pod.status === 'pending'

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/30" onClick={onClose}>
      <aside className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 px-6 py-5">
          <div>
            <div className="text-lg font-semibold text-slate-900">{parcel.id}</div>
            <div className="mt-1.5 flex items-center gap-2">
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${pending ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>{pending ? 'POD pending sync' : 'POD captured'}</span>
              <span className="text-xs text-slate-400">{fmtWhen(pod.at)}</span>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        <section className="border-t border-slate-100 px-6 py-5">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Receipt — {pod.mode}</div>
          {pod.mode === 'Signature' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3">
              <SignaturePreview />
              <div className="mt-1 text-xs text-slate-400">Signed by {pod.receiver}</div>
            </div>
          )}
          {pod.mode === 'Photo' && (
            <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
              <Icon name="grid" className="h-8 w-8" />
              <div className="mt-2 text-xs">Photo of the parcel at the drop</div>
            </div>
          )}
          {pod.mode === 'ePOD (OTP)' && (
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 px-4 py-4 text-center">
              <div className="text-xs text-emerald-700">OTP verified by consignee</div>
              <div className="mt-1 text-2xl font-semibold tracking-[0.3em] tabular-nums text-emerald-800">{pod.otp}</div>
            </div>
          )}
          {pod.mode === 'Consignee GRN' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-4">
              <div className="text-xs text-slate-400">GRN number from consignee</div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-slate-800">GRN-{parcel.id.slice(-6)}</div>
              <div className="mt-2 h-20 rounded-lg border border-dashed border-slate-300 bg-white text-center text-xs leading-[5rem] text-slate-400">Photo of stamped GRN copy</div>
            </div>
          )}
        </section>

        <section className="border-t border-slate-100 px-6 py-5">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Delivery</div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <div><div className="text-xs text-slate-400">Received by</div><div className="mt-0.5 text-sm font-medium text-slate-800">{pod.receiver}</div><div className="text-xs text-slate-400">{pod.relation}</div></div>
            <div><div className="text-xs text-slate-400">Captain</div><div className="mt-0.5 text-sm font-medium text-slate-800">{captainOf(parcel)}</div><div className="text-xs text-slate-400">{parcel.drsId}{captain ? ` · ${captain.regNo}` : ''}</div></div>
            <div>
              <div className="text-xs text-slate-400">Location check</div>
              <div className={`mt-0.5 text-sm font-medium ${pod.geoOk ? 'text-emerald-700' : 'text-amber-700'}`}>{pod.geoOk ? 'At the drop address' : 'Away from address'}</div>
            </div>
            <div><div className="text-xs text-slate-400">COD collected</div><div className="mt-0.5 text-sm font-medium text-slate-800">{parcel.cod ? `₹${parcel.cod.toLocaleString('en-IN')}` : 'Not applicable'}</div></div>
          </div>
        </section>

        <section className="border-t border-slate-100 px-6 py-5">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Consignee</div>
          <div className="text-sm font-semibold text-slate-900">{parcel.consignee.name}</div>
          <div className="text-sm text-slate-600">{parcel.consignee.address}, {parcel.consignee.city} {parcel.consignee.pincode}</div>
          <div className="mt-1 text-xs text-slate-400">{parcel.clientName} · {parcel.boxes} boxes · {parcel.weightKg} kg</div>
        </section>

        <div className="mt-auto border-t border-slate-100 px-6 py-4">
          <button type="button" disabled title="POD download is coming soon" className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-400 opacity-60">
            <Icon name="download" className="h-4 w-4" />
            Download POD
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Coming soon</span>
          </button>
        </div>
      </aside>
    </div>
  )
}

export default function POD() {
  const [params] = useSearchParams()
  const [tab, setTab] = useState('captured')
  const [range, setRange] = useState('any')
  const [client, setClient] = useState([])
  const [hub, setHub] = useState([])
  const [mode, setMode] = useState([])
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(params.get('docket'))

  const all = delivered()
  const q = query.trim().toLowerCase()
  const scoped = all.filter((p) => {
    if (client.length && !client.includes(p.clientName)) return false
    if (hub.length && !hub.includes(p.hubName)) return false
    if (mode.length && !mode.includes(p.pod.mode)) return false
    if (!inRange(p, range)) return false
    if (q && ![p.id, p.clientName, p.consignee.name, p.consignee.pincode, p.pod.receiver, captainOf(p), p.drsId].join(' ').toLowerCase().includes(q)) return false
    return true
  })
  const capturedN = scoped.filter((p) => p.pod.status === 'captured').length
  const pendingN = scoped.filter((p) => p.pod.status === 'pending').length
  const rows = scoped.filter((p) => tab === 'all' || p.pod.status === (tab === 'pending' ? 'pending' : 'captured')).sort((a, b) => b.pod.at - a.pod.at)
  const todayN = all.filter((p) => dayOf(p.pod.at) === todayDate()).length
  const selected = selectedId ? all.find((p) => p.id === selectedId) : null

  const TABS = [['captured', 'POD captured', capturedN], ['pending', 'POD pending', pendingN], ['all', 'All', scoped.length]]

  return (
    <div className="mx-auto max-w-[1500px] space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <BackButton />
          <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">POD (Proof of Delivery)</h1>
          <p className="mt-0.5 text-xs text-slate-500">Receipts captured by captains at the drop — OTP, signature, photo or consignee GRN.</p>
        </div>
        <button type="button" disabled title="Bulk POD download is coming soon" className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-400 opacity-60">
          <Icon name="download" className="h-4 w-4" />
          Download PODs
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Coming soon</span>
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Kpi label="Delivered" value={all.length} dot="bg-emerald-500" />
        <Kpi label="PODs today" value={todayN} dot="bg-sky-500" />
        <Kpi label="POD pending sync" value={all.filter((p) => p.pod.status === 'pending').length} dot="bg-amber-500" />
        <Kpi label="Via OTP" value={`${all.length ? Math.round((all.filter((p) => p.pod.mode === 'ePOD (OTP)').length / all.length) * 100) : 0}%`} dot="bg-slate-400" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-xl bg-slate-100 p-1 text-sm">
          {TABS.map(([k, l, n]) => (
            <button key={k} type="button" onClick={() => setTab(k)} className={`rounded-lg px-4 py-2 font-medium transition-colors ${tab === k ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500 hover:text-slate-700'}`}>
              {l} <span className="text-slate-400">({n})</span>
            </button>
          ))}
        </div>
        <select value={range} onChange={(e) => setRange(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 focus:outline focus:outline-2 focus:outline-brand-orange/40">
          {RANGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <MultiSelect label="Client" value={client} onChange={setClient} options={opts(count(all, (r) => r.clientName))} />
        <MultiSelect label="Mini Hub" value={hub} onChange={setHub} options={opts(count(all, (r) => r.hubName))} />
        <MultiSelect label="POD type" value={mode} onChange={setMode} options={POD_MODES.map((m) => ({ value: m, label: m, count: all.filter((p) => p.pod.mode === m).length }))} />
        <div className="relative ml-auto min-w-[240px] flex-1 sm:max-w-sm">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search docket, consignee, receiver, captain, DRS…"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40" />
        </div>
      </div>

      <div className={`${card} overflow-hidden`}>
        <div className="max-h-[calc(100vh-400px)] min-h-[200px] overflow-auto">
          <table className="w-full min-w-[1000px] border-collapse">
            <thead>
              <tr>
                <th className={th}>Docket / AWB</th>
                <th className={th}>Client</th>
                <th className={th}>Consignee</th>
                <th className={th}>Delivered</th>
                <th className={th}>Captain</th>
                <th className={th}>POD type</th>
                <th className={th}>Received by</th>
                <th className={th}>Location</th>
                <th className={th}>POD</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} onClick={() => setSelectedId(p.id)} className="cursor-pointer border-t border-slate-100 transition-colors hover:bg-slate-50/70">
                  <td className={`${td} font-medium text-slate-900`}>{p.id}</td>
                  <td className={td}>{p.clientName}</td>
                  <td className={td}>
                    <div className="font-medium text-slate-800">{p.consignee.name}</div>
                    <div className="text-xs text-slate-400">{p.consignee.pincode} · {p.consignee.city}</div>
                  </td>
                  <td className={`${td} whitespace-nowrap`}>{fmtDay(dayOf(p.pod.at))}, {new Date(p.pod.at).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}</td>
                  <td className={td}>{captainOf(p)}<div className="text-xs text-slate-400">{p.drsId}</div></td>
                  <td className={td}>{p.pod.mode}</td>
                  <td className={td}>{p.pod.receiver}<div className="text-xs text-slate-400">{p.pod.relation}</div></td>
                  <td className={`${td} whitespace-nowrap`}>
                    <span className={p.pod.geoOk ? 'text-emerald-700' : 'text-amber-700'}>{p.pod.geoOk ? 'At address' : 'Away'}</span>
                  </td>
                  <td className={td}>
                    <span className={`inline-block rounded-full px-2.5 py-1 text-[11px] font-medium ${p.pod.status === 'pending' ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'}`}>
                      {p.pod.status === 'pending' ? 'Pending sync' : 'Captured'}
                    </span>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={9} className="px-6 py-14 text-center text-sm text-slate-400">No PODs match.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {selected && <PodDrawer parcel={selected} onClose={() => setSelectedId(null)} />}
    </div>
  )
}
