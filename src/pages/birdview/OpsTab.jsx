import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import MultiSelect from '../order/MultiSelect.jsx'
import { card } from '../../components/ui.js'
import { PICKUPS_SEED, PICKUP_STATUS, MINI_HUBS } from '../../data/pickups.js'
import { PRS_SEED } from '../../data/prs.js'
import { PARCELS_SEED, DELIVERY_STATUS, DRS_SEED, DRS_STATUS, podStage, podAgeDays, todayDate } from '../../data/deliveries.js'
import { TRIP_STATUS, TRIP_STATUS_LABEL, TRIP_STATUS_BADGE, initTripsSeed } from '../../data/trips.js'
import { FLEET_SEED, VEHICLE_STATUS, COMPLIANCE_STATUS, ASSIGNMENT_QUEUE_SEED } from '../../data/fleet.js'
import { th, td, Panel, Kpi, BarList } from './ui.jsx'

const P = PICKUP_STATUS
const D = DELIVERY_STATUS
const dot = { bad: 'bg-rose-500', warn: 'bg-amber-500', info: 'bg-sky-500' }
const pctOf = (x, y) => (y ? `${Math.round((x / y) * 100)}%` : '—')

function Stat({ k, v, sub, tone }) {
  return (
    <div>
      <div className="text-xs text-slate-400">{k}</div>
      <div className={`mt-0.5 text-lg font-semibold tabular-nums ${tone === 'bad' ? 'text-rose-600' : 'text-slate-900'}`}>{v}</div>
      {sub && <div className="text-[11px] text-slate-400">{sub}</div>}
    </div>
  )
}

function MileCard({ step, title, sub, to, children }) {
  return (
    <section className={`${card} flex flex-col`}>
      <div className="flex items-start justify-between gap-2 px-5 pt-4">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{step}</div>
          <h2 className="mt-0.5 text-sm font-semibold text-slate-900">{title}</h2>
          <p className="text-xs text-slate-500">{sub}</p>
        </div>
        <Link to={to} className="shrink-0 text-xs font-medium text-brand-orange-dark hover:underline">Open</Link>
      </div>
      <div className="flex-1 space-y-4 px-5 pb-5 pt-3">{children}</div>
    </section>
  )
}

export default function OpsTab() {
  const [hub, setHub] = useState([])
  const [q, setQ] = useState('')
  initTripsSeed()
  const today = todayDate()
  const inHub = (name) => !hub.length || hub.includes(name)

  const pickups = PICKUPS_SEED.filter((p) => p.status !== P.DRAFT && inHub(p.dropMiniHubName))
  const prs = PRS_SEED.filter((r) => inHub(r.hubName))
  const parcels = PARCELS_SEED.filter((p) => inHub(p.hubName))
  const drs = DRS_SEED.filter((r) => inHub(r.hubName))
  const trips = initTripsSeed()

  const n = (arr, ...st) => arr.filter((x) => st.includes(x.status)).length

  // ── First mile ──
  const fm = {
    waiting: n(pickups, P.CREATED), assigned: n(pickups, P.ASSIGNED),
    onSite: n(pickups, P.ARRIVED, P.STARTED, P.IN_PROGRESS), picked: n(pickups, P.COMPLETED),
    atHub: n(pickups, P.AT_HUB, P.DROPPED), failed: n(pickups, P.FAILED),
  }
  const pById = Object.fromEntries(PICKUPS_SEED.map((p) => [p.id, p]))
  const prsActive = prs.filter((r) => r.pickupIds.some((id) => ![P.COMPLETED, P.AT_HUB, P.DROPPED, P.FAILED].includes(pById[id]?.status)))
  const fmKg = pickups.reduce((s, p) => s + (p.actualWeightKg ?? p.estWeightKg ?? 0), 0)

  // ── Last mile ──
  const lm = {
    atHub: n(parcels, D.AT_HUB), assigned: n(parcels, D.ASSIGNED), out: n(parcels, D.OUT),
    delivered: n(parcels, D.DELIVERED), exception: n(parcels, D.EXCEPTION),
  }
  const breached = parcels.filter((p) => p.status === D.AT_HUB && p.scheduledDate < today).length
  const delivered = parcels.filter((p) => p.status === D.DELIVERED)
  const podMissing = delivered.filter((p) => ['missing', 'sync'].includes(podStage(p)))
  const podOld = podMissing.filter((p) => podAgeDays(p) >= 4)
  const drsActive = drs.filter((r) => r.status !== DRS_STATUS.COMPLETED)
  const stopsPerRun = drs.length ? (drs.reduce((s, r) => s + r.parcelIds.length, 0) / drs.length).toFixed(1) : '—'

  // ── Mid mile ──
  const tIn = trips.filter((t) => t.status === TRIP_STATUS.IN_TRANSIT)
  const tSched = trips.filter((t) => t.status === TRIP_STATUS.SCHEDULED)
  const tDone = trips.filter((t) => t.status === TRIP_STATUS.DELIVERED)
  const onTime = tDone.filter((t) => t.onTime).length
  const avgUtil = trips.length ? Math.round(trips.reduce((s, t) => s + t.utilization, 0) / trips.length) : 0
  const tripEx = trips.filter((t) => t.exceptions.length)
  const kgOnRoad = tIn.reduce((s, t) => s + t.weightKg, 0)

  // ── Fleet ──
  const fleet = FLEET_SEED
  const fs = (st) => fleet.filter((v) => v.status === st).length
  const compBad = fleet.filter((v) => v.compliance !== COMPLIANCE_STATUS.VALID)

  // ── Hubs table ──
  const hubRows = MINI_HUBS.filter((h) => inHub(h.name)).map((h) => {
    const ps = PARCELS_SEED.filter((p) => p.hubName === h.name)
    const pu = PICKUPS_SEED.filter((p) => p.dropMiniHubName === h.name && p.status !== P.DRAFT)
    return {
      name: h.name, city: h.city,
      pickups: pu.length, atHubIn: pu.filter((p) => [P.AT_HUB, P.DROPPED].includes(p.status)).length,
      waiting: ps.filter((p) => p.status === D.AT_HUB).length, out: ps.filter((p) => p.status === D.OUT).length,
      delivered: ps.filter((p) => p.status === D.DELIVERED).length, exc: ps.filter((p) => p.status === D.EXCEPTION).length,
      late: ps.filter((p) => p.status === D.AT_HUB && p.scheduledDate < today).length,
    }
  }).filter((r) => r.pickups || r.waiting || r.out || r.delivered || r.exc).sort((x, y) => y.waiting - x.waiting)

  // ── Needs attention ──
  const attention = []
  if (fm.waiting) attention.push({ tone: 'warn', t: `${fm.waiting} pickup${fm.waiting > 1 ? 's' : ''} waiting for a run sheet`, to: '/order-module/prs', c: 'First mile' })
  if (fm.failed) attention.push({ tone: 'bad', t: `${fm.failed} failed pickup${fm.failed > 1 ? 's' : ''} to reschedule`, to: '/order-module/prs', c: 'First mile' })
  if (breached) attention.push({ tone: 'bad', t: `${breached} parcel${breached > 1 ? 's' : ''} at hubs past their delivery date`, to: '/delivery-module/dashboard', c: 'Last mile' })
  if (lm.exception) attention.push({ tone: 'bad', t: `${lm.exception} delivery exception${lm.exception > 1 ? 's' : ''} waiting for a decision`, to: '/delivery-module/dashboard', c: 'Last mile' })
  if (podOld.length) attention.push({ tone: 'bad', t: `${podOld.length} POD${podOld.length > 1 ? 's' : ''} missing for 4+ days`, to: '/delivery-module/pod', c: 'POD' })
  else if (podMissing.length) attention.push({ tone: 'warn', t: `${podMissing.length} POD${podMissing.length > 1 ? 's' : ''} not in yet`, to: '/delivery-module/pod', c: 'POD' })
  if (tripEx.length) attention.push({ tone: 'bad', t: `${tripEx.length} trip${tripEx.length > 1 ? 's' : ''} with a reported exception`, to: '/trip-management/tracking', c: 'Mid mile' })
  if (ASSIGNMENT_QUEUE_SEED.length) attention.push({ tone: 'warn', t: `${ASSIGNMENT_QUEUE_SEED.length} manifest${ASSIGNMENT_QUEUE_SEED.length > 1 ? 's' : ''} waiting for a truck`, to: '/supply-fleet-module/truck-assignment', c: 'Mid mile' })
  if (compBad.length) attention.push({ tone: 'warn', t: `${compBad.length} vehicle${compBad.length > 1 ? 's' : ''} with expiring or expired papers`, to: '/supply-fleet-module/fleet-roster', c: 'Fleet' })

  // ── Search across ids ──
  const ql = q.trim().toLowerCase()
  const results = useMemo(() => {
    if (!ql) return []
    const out = []
    const add = (kind, id, detail, to) => { if (`${id} ${detail}`.toLowerCase().includes(ql)) out.push({ kind, id, detail, to }) }
    PICKUPS_SEED.forEach((p) => add('Pickup', p.id, `${p.clientName} · ${p.dropMiniHubName} · ${p.status.replace(/_/g, ' ')}`, '/order-module/my-orders'))
    PRS_SEED.forEach((r) => add('PRS', r.id, `${r.hubName} · ${r.driverName}`, '/order-module/prs'))
    PARCELS_SEED.forEach((p) => add('Docket', p.id, `${p.clientName} · ${p.consignee.name} · ${p.hubName}`, `/delivery-module/pod?docket=${p.id}`))
    DRS_SEED.forEach((r) => add('DRS', r.id, `${r.hubName} · ${r.driverName ?? 'no captain'}`, '/delivery-module/drs'))
    trips.forEach((t) => add('Trip', t.id, `${t.lane} · ${t.vehicle.regNo}`, '/trip-management/tracking'))
    fleet.forEach((v) => add('Vehicle', v.regNo, `${v.driverName} · ${v.city}`, '/supply-fleet-module/fleet-roster'))
    return out.slice(0, 12)
  }, [ql, trips, fleet])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <MultiSelect label="Mini Hub" value={hub} onChange={setHub} options={MINI_HUBS.map((h) => ({ value: h.name, label: `${h.name} · ${h.city}` }))} />
        {hub.length > 0 && <button type="button" onClick={() => setHub([])} className="text-xs font-medium text-slate-500 hover:text-slate-800">Clear</button>}
        <div className="relative ml-auto min-w-[240px] flex-1 sm:max-w-sm">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a docket, pickup, PRS, DRS, trip or vehicle"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40" />
        </div>
      </div>
      <p className="text-xs text-slate-400">Live from the pickup, delivery, trip and fleet modules. The Mini Hub filter applies to first and last mile; trips and fleet are network-wide.</p>

      {ql && (
        <Panel title={`Search results (${results.length})`}>
          {results.length === 0 ? <p className="text-sm text-slate-400">Nothing found.</p> : (
            <div className="divide-y divide-slate-100">
              {results.map((r) => (
                <Link key={`${r.kind}-${r.id}`} to={r.to} className="flex items-center gap-3 py-2 text-sm hover:bg-slate-50">
                  <span className="w-16 shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-center text-[11px] font-medium text-slate-600">{r.kind}</span>
                  <span className="font-medium text-slate-900">{r.id}</span>
                  <span className="truncate text-xs text-slate-500">{r.detail}</span>
                </Link>
              ))}
            </div>
          )}
        </Panel>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Kpi dot="#0ea5e9" label="First-mile runs active" value={prsActive.length} sub={`${prs.length} PRS in total`} />
        <Kpi dot="#8b5cf6" label="Mid-mile trips on road" value={tIn.length} sub={`${tSched.length} scheduled`} />
        <Kpi dot="#f97316" label="Last-mile runs active" value={drsActive.length} sub={`${drs.length} DRS in total`} />
        <Kpi dot="#64748b" label="Parcels waiting at hubs" value={lm.atHub} sub={breached ? `${breached} past date` : 'none late'} />
        <Kpi dot="#e11d48" label="Open exceptions" value={fm.failed + lm.exception + tripEx.length} sub="Pickup, delivery and trip" />
        <Kpi dot="#059669" label="Vehicles available" value={fs(VEHICLE_STATUS.AVAILABLE)} sub={`${fs(VEHICLE_STATUS.ON_TRIP)} on trip · ${fs(VEHICLE_STATUS.MAINTENANCE)} in repair`} />
      </div>

      {attention.length > 0 && (
        <Panel title="Needs attention" sub="Things that are stuck or late right now. Each one opens the screen where you can act.">
          <div className="grid gap-x-8 md:grid-cols-2">
            {attention.map((x) => (
              <Link key={x.t} to={x.to} className="flex items-center gap-3 border-t border-slate-100 py-2.5 text-sm first:border-t-0 hover:bg-slate-50 md:[&:nth-child(2)]:border-t-0">
                <span className={`h-2 w-2 shrink-0 rounded-full ${dot[x.tone]}`} />
                <span className="flex-1 text-slate-800">{x.t}</span>
                <span className="text-[11px] text-slate-400">{x.c}</span>
              </Link>
            ))}
          </div>
        </Panel>
      )}

      <div className="grid gap-4 xl:grid-cols-3">
        <MileCard step="First mile" title="Pickup" sub="From client site to the Mini Hub" to="/order-module/prs">
          <BarList color="#0ea5e9" fmt={String} rows={[
            { k: 'Waiting for run sheet', v: fm.waiting }, { k: 'Assigned to a run', v: fm.assigned }, { k: 'At the pickup site', v: fm.onSite },
            { k: 'Picked up', v: fm.picked }, { k: 'Reached Mini Hub', v: fm.atHub, color: '#059669' }, { k: 'Failed', v: fm.failed, color: '#e11d48' },
          ]} />
          <div className="grid grid-cols-3 gap-3 border-t border-slate-100 pt-3">
            <Stat k="Pickups" v={pickups.length} sub={`${Math.round(fmKg).toLocaleString('en-IN')} kg`} />
            <Stat k="Success rate" v={pctOf(fm.picked + fm.atHub, fm.picked + fm.atHub + fm.failed)} sub="Not failed" />
            <Stat k="Per run" v={prs.length ? (prs.reduce((s, r) => s + r.pickupIds.length, 0) / prs.length).toFixed(1) : '—'} sub="Pickups per PRS" />
          </div>
        </MileCard>

        <MileCard step="Mid mile" title="Trips" sub="Hub to hub on a manifest" to="/trip-management/tracking">
          <BarList color="#8b5cf6" fmt={String} rows={[
            { k: 'Manifests waiting for truck', v: ASSIGNMENT_QUEUE_SEED.length, color: '#f59e0b' }, { k: 'Scheduled', v: tSched.length }, { k: 'In transit', v: tIn.length },
            { k: 'Delivered', v: tDone.length, color: '#059669' }, { k: 'With an exception', v: tripEx.length, color: '#e11d48' },
          ]} />
          <div className="grid grid-cols-3 gap-3 border-t border-slate-100 pt-3">
            <Stat k="On time" v={pctOf(onTime, tDone.length)} sub={`${onTime} of ${tDone.length} delivered`} />
            <Stat k="Load factor" v={`${avgUtil}%`} sub="Average utilisation" />
            <Stat k="On the road" v={`${(kgOnRoad / 1000).toFixed(1)} t`} sub="In transit now" />
          </div>
        </MileCard>

        <MileCard step="Last mile" title="Delivery" sub="From the Mini Hub to the consignee" to="/delivery-module/drs">
          <BarList color="#f97316" fmt={String} rows={[
            { k: 'Waiting at hub', v: lm.atHub, color: '#64748b' }, { k: 'On a run sheet', v: lm.assigned }, { k: 'Out for delivery', v: lm.out },
            { k: 'Delivered', v: lm.delivered, color: '#059669' }, { k: 'Exception', v: lm.exception, color: '#e11d48' },
          ]} />
          <div className="grid grid-cols-3 gap-3 border-t border-slate-100 pt-3">
            <Stat k="Delivered" v={pctOf(lm.delivered, lm.delivered + lm.exception)} sub="Of attempted" />
            <Stat k="Stops per run" v={stopsPerRun} sub="Per DRS" />
            <Stat k="POD pending" v={podMissing.length} sub={podOld.length ? `${podOld.length} over 3 days` : 'none over 3 days'} tone={podOld.length ? 'bad' : undefined} />
          </div>
        </MileCard>
      </div>

      <Panel title="Mini Hubs" sub="Parcels and pickups at every hub. Sorted by what is waiting to go out."
        right={<span className="text-xs text-slate-400">{hubRows.length} hubs</span>}>
        <div className="-mx-5 overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse">
            <thead><tr>
              <th className={th}>Mini Hub</th><th className={th}>Pickups dropping here</th><th className={th}>Reached hub</th>
              <th className={th}>Waiting for delivery</th><th className={th}>Past date</th><th className={th}>Out for delivery</th><th className={th}>Delivered</th><th className={th}>Exceptions</th>
            </tr></thead>
            <tbody>
              {hubRows.map((r) => (
                <tr key={r.name} className="border-t border-slate-100 hover:bg-slate-50/70">
                  <td className={td}><div className="font-medium text-slate-900">{r.name}</div><div className="text-xs text-slate-400">{r.city}</div></td>
                  <td className={td}>{r.pickups}</td><td className={td}>{r.atHubIn}</td>
                  <td className={`${td} font-medium text-slate-900`}>{r.waiting}</td>
                  <td className={`${td} ${r.late ? 'font-medium text-rose-600' : 'text-slate-400'}`}>{r.late}</td>
                  <td className={td}>{r.out}</td><td className={td}>{r.delivered}</td>
                  <td className={`${td} ${r.exc ? 'font-medium text-rose-600' : 'text-slate-400'}`}>{r.exc}</td>
                </tr>
              ))}
              {hubRows.length === 0 && <tr><td colSpan={8} className="px-6 py-8 text-center text-sm text-slate-400">No activity at these hubs.</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Trips" sub="Mid-mile trips that are not delivered yet" right={<Link to="/trip-management/tracking" className="text-xs font-medium text-brand-orange-dark hover:underline">Trip tracking</Link>}>
          <div className="space-y-2">
            {[...tIn, ...tSched].map((t) => (
              <div key={t.id} className="rounded-xl border border-slate-200 px-3.5 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900">{t.id}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${TRIP_STATUS_BADGE[t.status]}`}>{TRIP_STATUS_LABEL[t.status]}</span>
                </div>
                <div className="mt-0.5 truncate text-xs text-slate-600">{t.lane}</div>
                <div className="mt-1.5 flex items-center gap-3 text-[11px] text-slate-400">
                  <span>{t.vehicle.regNo}</span><span>{t.awbCount} dockets · {t.weightKg.toLocaleString('en-IN')} kg</span>
                  <span className="ml-auto">Load {t.utilization}%</span>
                </div>
                <div className="mt-1 h-1.5 rounded-full bg-slate-100"><div className={`h-1.5 rounded-full ${t.utilization < 65 ? 'bg-amber-400' : 'bg-violet-500'}`} style={{ width: `${t.utilization}%` }} /></div>
                {t.exceptions.length > 0 && <div className="mt-1.5 text-[11px] font-medium text-rose-600">{t.exceptions[0].note}</div>}
              </div>
            ))}
            {tIn.length + tSched.length === 0 && <p className="text-sm text-slate-400">No trips on the road.</p>}
          </div>
        </Panel>

        <Panel title="Fleet" sub="Vehicles and the papers they need" right={<Link to="/supply-fleet-module/fleet" className="text-xs font-medium text-brand-orange-dark hover:underline">Fleet</Link>}>
          <BarList color="#059669" fmt={String} rows={[
            { k: 'Available', v: fs(VEHICLE_STATUS.AVAILABLE) }, { k: 'On trip', v: fs(VEHICLE_STATUS.ON_TRIP), color: '#8b5cf6' }, { k: 'Maintenance', v: fs(VEHICLE_STATUS.MAINTENANCE), color: '#f59e0b' },
          ]} />
          <div className="mt-3 grid grid-cols-3 gap-3 border-t border-slate-100 pt-3">
            <Stat k="Owned" v={fleet.filter((v) => v.ownership === 'Owned').length} />
            <Stat k="Vendor" v={fleet.filter((v) => v.ownership === 'Vendor').length} />
            <Stat k="Papers to fix" v={compBad.length} tone={compBad.length ? 'bad' : undefined} />
          </div>
          {compBad.length > 0 && (
            <div className="mt-3 space-y-1.5">
              {compBad.map((v) => (
                <div key={v.id} className="flex items-center gap-3 rounded-lg bg-slate-50 px-3 py-2 text-xs">
                  <span className="font-medium text-slate-800">{v.regNo}</span>
                  <span className="text-slate-500">{v.driverName} · {v.city}</span>
                  <span className={`ml-auto font-medium ${v.compliance === COMPLIANCE_STATUS.EXPIRED ? 'text-rose-600' : 'text-amber-600'}`}>{v.compliance === COMPLIANCE_STATUS.EXPIRED ? 'Expired' : 'Expiring'}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  )
}
