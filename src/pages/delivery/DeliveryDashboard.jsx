import BackButton from '../../components/BackButton.jsx'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { card } from '../../components/ui.js'
import MultiSelect from '../order/MultiSelect.jsx'
import DeliveryDrawer from './DeliveryDrawer.jsx'
import {
  PARCELS_SEED, DELIVERY_STATUS, DELIVERY_STATUS_LABEL, DELIVERY_STATUS_BADGE, DELIVERY_TYPE, DELIVERY_TYPE_LABEL,
  todayDate, offsetDate,
} from '../../data/deliveries.js'
import { fmtDay } from './deliveryFormat.js'

// Operational tabs — each groups the statuses an ops person works on together.
// Exceptions is a tab of its own (the work queue for failed attempts).
const TABS = [
  { key: 'all', label: 'All parcels', statuses: null },
  { key: 'ready', label: 'Ready for delivery', statuses: [DELIVERY_STATUS.AT_HUB] },
  { key: 'assigned', label: 'DRS assigned', statuses: [DELIVERY_STATUS.ASSIGNED] },
  { key: 'out', label: 'Out for delivery', statuses: [DELIVERY_STATUS.OUT] },
  { key: 'delivered', label: 'Delivered', statuses: [DELIVERY_STATUS.DELIVERED] },
  { key: 'exceptions', label: 'Exceptions', statuses: [DELIVERY_STATUS.EXCEPTION] },
]

const DATE_RANGES = [
  ['any', 'All dates'],
  ['overdue', 'Breached (before today)'],
  ['today', 'Today'],
  ['tomorrow', 'Tomorrow'],
  ['next7', 'Next 7 days'],
  ['last7', 'Last 7 days'],
]

const OPEN = [DELIVERY_STATUS.AT_HUB, DELIVERY_STATUS.ASSIGNED, DELIVERY_STATUS.OUT, DELIVERY_STATUS.EXCEPTION]

const count = (rows, get) => {
  const m = new Map()
  rows.forEach((r) => { const k = get(r); if (k != null && k !== '') m.set(k, (m.get(k) ?? 0) + 1) })
  return m
}
const opts = (m, labelOf = (v) => v) => [...m.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0]))).map(([value, c]) => ({ value, label: labelOf(value), count: c }))

function inDateRange(p, range, today) {
  if (range === 'any') return true
  const d = p.scheduledDate
  if (range === 'overdue') return d < today && OPEN.includes(p.status)
  if (range === 'today') return d === today
  if (range === 'tomorrow') return d === offsetDate(1)
  if (range === 'next7') return d >= today && d <= offsetDate(7)
  if (range === 'last7') return d >= offsetDate(-7) && d <= today
  return true
}

const th = 'sticky top-0 z-10 whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500'
const td = 'px-3 py-3 text-[13px] text-slate-700'

export default function DeliveryDashboard() {
  const [, bump] = useState(0)
  const refresh = () => bump((n) => n + 1)

  const today = todayDate()
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('all')
  const [range, setRange] = useState('any')
  const [client, setClient] = useState([])
  const [hub, setHub] = useState([])
  const [type, setType] = useState([])
  const [reason, setReason] = useState([])
  const [selectedId, setSelectedId] = useState(null)

  const q = query.trim().toLowerCase()
  const scoped = PARCELS_SEED.filter((p) => {
    if (client.length && !client.includes(p.clientName)) return false
    if (hub.length && !hub.includes(p.hubName)) return false
    if (type.length && !type.includes(p.type)) return false
    if (!inDateRange(p, range, today)) return false
    if (q) {
      const hay = [p.id, p.clientName, p.consignee.name, p.consignee.pincode, p.consignee.city, p.consignee.phone, p.hubName, p.drsId].filter(Boolean).join(' ').toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const tabDef = TABS.find((t) => t.key === tab)
  const tabCount = (t) => (t.statuses ? scoped.filter((p) => t.statuses.includes(p.status)).length : scoped.length)
  const inTab = scoped.filter((p) => !tabDef.statuses || tabDef.statuses.includes(p.status))
  const rows = useMemo(
    () => inTab.filter((p) => tab !== 'exceptions' || reason.length === 0 || reason.includes(p.exception?.reason)).sort((a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.id.localeCompare(b.id)),
    [inTab, tab, reason], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const exceptionReasons = opts(count(scoped.filter((p) => p.status === DELIVERY_STATUS.EXCEPTION), (p) => p.exception?.reason))

  const breached = (p) => p.scheduledDate < today && OPEN.includes(p.status)
  const breachedCount = scoped.filter(breached).length
  const totalKg = rows.reduce((a, r) => a + r.weightKg, 0)
  const selected = selectedId ? PARCELS_SEED.find((p) => p.id === selectedId) : null
  const active = client.length + hub.length + type.length + (range !== 'any' ? 1 : 0)

  function clearAll() {
    setClient([]); setHub([]); setType([]); setReason([]); setRange('any'); setQuery('')
  }

  const showExtra = tab === 'exceptions'

  return (
    <div className="mx-auto max-w-[1500px] space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <BackButton />
          <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Delivery Dashboard</h1>
          <p className="mt-0.5 text-xs text-slate-500">Every parcel that reached a destination Mini Hub — waiting, out for delivery, delivered, or stuck on an exception.</p>
        </div>
        <Link to="/delivery-module/create-request" className="inline-flex items-center gap-1 rounded-lg bg-brand-orange px-3 py-1.5 text-[13px] font-medium text-white transition-colors hover:bg-brand-orange-dark">
          <Icon name="plus" className="h-3.5 w-3.5" />Create delivery request
        </Link>
      </div>

      {/* Operational tabs — big counts, one per working queue */}
      <div className={`${card} flex overflow-x-auto`}>
        {TABS.map((t) => {
          const on = tab === t.key
          const n = tabCount(t)
          return (
            <button key={t.key} type="button" onClick={() => setTab(t.key)}
              className={`min-w-[130px] flex-1 border-b-[3px] px-4 py-3 text-left transition-colors ${on ? 'border-brand-orange bg-orange-50/40' : 'border-transparent hover:bg-slate-50'}`}>
              <div className={`text-[26px] font-semibold leading-none tabular-nums ${on ? 'text-brand-orange' : t.key === 'exceptions' && n > 0 ? 'text-red-500' : 'text-slate-500'}`}>{n}</div>
              <div className={`mt-1.5 text-[11px] font-semibold uppercase tracking-wide ${on ? 'text-brand-orange' : 'text-slate-400'}`}>{t.label}</div>
            </button>
          )
        })}
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Filter by</span>
        <select
          value={range}
          onChange={(e) => setRange(e.target.value)}
          title="Promised delivery date"
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 focus:outline focus:outline-2 focus:outline-brand-orange/40"
        >
          {DATE_RANGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <MultiSelect label="Client" value={client} onChange={setClient} options={opts(count(PARCELS_SEED, (r) => r.clientName))} />
        <MultiSelect label="Mini Hub" value={hub} onChange={setHub} options={opts(count(PARCELS_SEED, (r) => r.hubName))} />
        <MultiSelect label="Type" value={type} onChange={setType} options={opts(count(PARCELS_SEED, (r) => r.type), (v) => DELIVERY_TYPE_LABEL[v])} />
        <div className="relative ml-auto min-w-[240px] flex-1 sm:max-w-sm">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search docket, consignee, pincode, phone, DRS…"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-8 text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40"
          />
          {query && <button type="button" onClick={() => setQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"><Icon name="close" className="h-3.5 w-3.5" /></button>}
        </div>
      </div>

      {/* Exceptions: reason breakdown — click to narrow the queue */}
      {tab === 'exceptions' && exceptionReasons.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">Reason</span>
          {exceptionReasons.map((r) => {
            const on = reason.includes(r.value)
            return (
              <button key={r.value} type="button" onClick={() => setReason((cur) => (on ? cur.filter((x) => x !== r.value) : [...cur, r.value]))}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${on ? 'border-red-300 bg-red-50 text-red-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
                {r.label} <span className="ml-1 tabular-nums text-slate-400">{r.count}</span>
              </button>
            )
          })}
        </div>
      )}

      <div className={`${card} overflow-hidden`}>
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-2.5">
          <span className="text-[13px] text-slate-500">
            <span className="font-semibold tabular-nums text-slate-900">{rows.length}</span> parcels ·{' '}
            <span className="font-semibold tabular-nums text-slate-900">{totalKg.toLocaleString('en-IN')}</span> kg
          </span>
          {breachedCount > 0 && <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-600">{breachedCount} breached</span>}
          {(active > 0 || query || tab !== 'all') && (
            <button type="button" onClick={() => { clearAll(); setTab('all') }} className="ml-auto text-[13px] font-medium text-slate-500 hover:text-slate-900">Clear all</button>
          )}
        </div>

        <div className="max-h-[calc(100vh-380px)] min-h-[200px] overflow-auto">
          <table className="w-full min-w-[1000px] border-collapse">
            <thead>
              <tr>
                <th className={th}>Docket / AWB</th>
                <th className={th}>Client</th>
                <th className={th}>Consignee</th>
                <th className={th}>Mini Hub</th>
                <th className={th}>Wt · Boxes</th>
                <th className={th}>Promised</th>
                <th className={th}>{showExtra ? 'Reason' : 'DRS'}</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} onClick={() => setSelectedId(p.id)} className="cursor-pointer border-t border-slate-100 transition-colors hover:bg-slate-50/70">
                  <td className={`${td} font-medium text-slate-900`}>
                    {p.id}
                    {p.type !== DELIVERY_TYPE.STANDARD && <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{DELIVERY_TYPE_LABEL[p.type]}</span>}
                  </td>
                  <td className={td}>{p.clientName}</td>
                  <td className={td}>
                    <div className="font-medium text-slate-800">{p.consignee.name}</div>
                    <div className="text-xs text-slate-400">{p.consignee.pincode} · {p.consignee.city}</div>
                  </td>
                  <td className={td}>{p.hubName}</td>
                  <td className={`${td} whitespace-nowrap tabular-nums`}>
                    {p.weightKg} kg · {p.boxes}
                    {p.cod > 0 && <span className="ml-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">COD ₹{p.cod.toLocaleString('en-IN')}</span>}
                  </td>
                  <td className={`${td} whitespace-nowrap`}>
                    <span className={breached(p) ? 'font-medium text-red-600' : p.scheduledDate === today ? 'font-medium text-brand-orange-dark' : 'text-slate-500'}>
                      {fmtDay(p.scheduledDate)}{p.scheduledTime ? ` · ${p.scheduledTime}` : ''}
                    </span>
                  </td>
                  <td className={td}>
                    {showExtra ? <span className="text-red-600">{p.exception?.reason ?? '—'}</span> : p.drsId ?? <span className="text-slate-300">—</span>}
                  </td>
                  <td className={td}>
                    <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${DELIVERY_STATUS_BADGE[p.status]}`}>{DELIVERY_STATUS_LABEL[p.status]}</span>
                    {p.attempts > 0 && <span className="ml-1.5 text-xs text-slate-400">attempt {p.attempts}</span>}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr><td colSpan={8} className="px-6 py-14 text-center text-sm text-slate-400">No parcels match.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selected && <DeliveryDrawer parcel={selected} onClose={() => setSelectedId(null)} onChanged={refresh} />}
    </div>
  )
}
