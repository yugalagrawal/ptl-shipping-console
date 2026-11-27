import BackButton from '../../components/BackButton.jsx'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { card, btnPrimary, btnSecondary } from '../../components/ui.js'
import MultiSelect from '../order/MultiSelect.jsx'
import {
  PARCELS_SEED, DELIVERY_STATUS, DRS_SEED, DELIVERY_FLEET, POD_MODES, todayDate, offsetDate,
  podStage, POD_STAGE_LABEL, POD_STAGE_BADGE, podAgeDays, codShort,
  POD_REJECT_REASONS, POD_SUBMIT_MODES, reviewPod, submitPods, chasePod,
} from '../../data/deliveries.js'
import { fmtWhen, fmtDay } from './deliveryFormat.js'

const deliveredAll = () => PARCELS_SEED.filter((p) => p.status === DELIVERY_STATUS.DELIVERED)
const captainOf = (p) => DRS_SEED.find((d) => d.id === p.drsId)?.driverName ?? '—'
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
const rupee = (n) => `₹${Number(n).toLocaleString('en-IN')}`
const ageLabel = (d) => (d <= 0 ? 'Today' : d === 1 ? '1 day' : `${d} days`)

const RANGES = [['any', 'All time'], ['today', 'Today'], ['yesterday', 'Yesterday'], ['last7', 'Last 7 days']]
const inRange = (p, range) => {
  if (range === 'any') return true
  const d = dayOf(p.deliveredAt)
  if (range === 'today') return d === todayDate()
  if (range === 'yesterday') return d === offsetDate(-1)
  return d >= offsetDate(-7)
}
const AGE_BUCKETS = [['0-1', '0–1 days', (d) => d <= 1], ['2-3', '2–3 days', (d) => d >= 2 && d <= 3], ['4+', '4+ days', (d) => d >= 4]]

const TAB_STAGES = {
  received: ['received', 'accepted'],
  pending: ['missing', 'sync'],
  rejected: ['rejected'],
  submitted: ['submitted'],
}

const th = 'sticky top-0 z-10 whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500'
const td = 'px-3 py-3 text-[13px] text-slate-700'
const inputCls = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40'

function Kpi({ label, value, dot, hint }) {
  return (
    <div className={`p-4 ${card}`}>
      <div className="flex items-center gap-2">
        <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
        <span className="text-xs font-medium text-slate-500">{label}</span>
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-slate-400">{hint}</div>}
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

function Modal({ title, children, onClose }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onClick={onClose}>
      <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 text-base font-semibold text-slate-900">{title}</div>
        {children}
      </div>
    </div>
  )
}

function RejectDialog({ ids, onClose, onDone }) {
  const [reason, setReason] = useState('')
  return (
    <Modal title={`Reject POD${ids.length > 1 ? `s (${ids.length})` : ''}`} onClose={onClose}>
      <p className="mb-3 text-xs text-slate-500">The captain is asked to capture the POD again.</p>
      <label className="block text-xs text-slate-400">Reason <span className="text-brand-orange-dark">*</span>
        <select value={reason} onChange={(e) => setReason(e.target.value)} className={`${inputCls} mt-1`}>
          <option value="">Choose a reason</option>
          {POD_REJECT_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
        </select>
      </label>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onClose} className={btnSecondary}>Cancel</button>
        <button type="button" disabled={!reason} onClick={() => { reviewPod(ids, 'reject', reason); onDone() }} className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-50`}>Reject</button>
      </div>
    </Modal>
  )
}

function SubmitDialog({ ids, onClose, onDone }) {
  const [mode, setMode] = useState(POD_SUBMIT_MODES[0])
  const [ref, setRef] = useState('')
  return (
    <Modal title={`Mark submitted to client${ids.length > 1 ? ` (${ids.length})` : ''}`} onClose={onClose}>
      <div className="space-y-3">
        <label className="block text-xs text-slate-400">Sent by
          <select value={mode} onChange={(e) => setMode(e.target.value)} className={`${inputCls} mt-1`}>
            {POD_SUBMIT_MODES.map((m) => <option key={m}>{m}</option>)}
          </select>
        </label>
        <label className="block text-xs text-slate-400">{mode === 'Courier' ? 'Courier / docket number' : mode === 'Email' ? 'Email sent to' : 'Reference'} <span className="text-brand-orange-dark">*</span>
          <input value={ref} onChange={(e) => setRef(e.target.value)} className={`${inputCls} mt-1`} />
        </label>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <button type="button" onClick={onClose} className={btnSecondary}>Cancel</button>
        <button type="button" disabled={!ref.trim()} onClick={() => { submitPods(ids, { mode, ref: ref.trim() }); onDone() }} className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-50`}>Mark submitted</button>
      </div>
    </Modal>
  )
}

function TimelineRow({ done, label, when, note }) {
  return (
    <li className="flex gap-3">
      <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${done ? 'bg-emerald-500' : 'bg-slate-200'}`} />
      <div>
        <div className={`text-sm ${done ? 'font-medium text-slate-800' : 'text-slate-400'}`}>{label}</div>
        {(when || note) && <div className="text-xs text-slate-400">{[when, note].filter(Boolean).join(' · ')}</div>}
      </div>
    </li>
  )
}

function PodDrawer({ parcel, onClose, onAct }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const { pod } = parcel
  const stage = podStage(parcel)
  const captain = DELIVERY_FLEET.find((v) => v.driverName === captainOf(parcel))
  const short = codShort(parcel)
  const age = podAgeDays(parcel)

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/30" onClick={onClose}>
      <aside className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 px-6 py-5">
          <div>
            <div className="text-lg font-semibold text-slate-900">{parcel.id}</div>
            <div className="mt-1.5 flex items-center gap-2">
              <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${POD_STAGE_BADGE[stage]}`}>{POD_STAGE_LABEL[stage]}</span>
              <span className="text-xs text-slate-400">Delivered {fmtWhen(parcel.deliveredAt)}</span>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        {stage === 'rejected' && (
          <div className="mx-6 mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <div className="font-semibold">Rejected: {pod.rejection.reason}</div>
            <div className="mt-0.5 text-xs text-rose-700">{pod.rejection.by} · {fmtWhen(pod.rejection.at)}</div>
          </div>
        )}

        <section className="border-t border-slate-100 px-6 py-5">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Receipt{pod ? ` — ${pod.mode}` : ''}</div>
          {!pod && (
            <div className="rounded-xl border border-red-100 bg-red-50/60 px-4 py-4 text-sm text-red-700">
              Delivered {ageLabel(age)} ago, but the captain has not uploaded a POD yet.
              {parcel.podChasedAt && <div className="mt-1 text-xs text-red-600">Captain reminded {fmtWhen(parcel.podChasedAt)}.</div>}
            </div>
          )}
          {pod?.mode === 'Signature' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3">
              <SignaturePreview />
              <div className="mt-1 text-xs text-slate-400">Signed by {pod.receiver}</div>
            </div>
          )}
          {pod?.mode === 'Photo' && (
            <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-400">
              <Icon name="grid" className="h-8 w-8" />
              <div className="mt-2 text-xs">Photo of the parcel at the drop</div>
            </div>
          )}
          {pod?.mode === 'ePOD (OTP)' && (
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 px-4 py-4 text-center">
              <div className="text-xs text-emerald-700">OTP verified by consignee</div>
              <div className="mt-1 text-2xl font-semibold tracking-[0.3em] tabular-nums text-emerald-800">{pod.otp}</div>
            </div>
          )}
          {pod?.mode === 'Consignee GRN' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-4">
              <div className="text-xs text-slate-400">GRN number from consignee</div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-slate-800">GRN-{parcel.id.slice(-6)}</div>
              <div className="mt-2 h-20 rounded-lg border border-dashed border-slate-300 bg-white text-center text-xs leading-[5rem] text-slate-400">Photo of stamped GRN copy</div>
            </div>
          )}
        </section>

        <section className="border-t border-slate-100 px-6 py-5">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Delivery checks</div>
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <div>
              <div className="text-xs text-slate-400">Received by</div>
              <div className="mt-0.5 text-sm font-medium text-slate-800">{pod?.receiver ?? '—'}</div>
              <div className="text-xs text-slate-400">{pod?.relation ?? ''}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Captain</div>
              <div className="mt-0.5 text-sm font-medium text-slate-800">{captainOf(parcel)}</div>
              <div className="text-xs text-slate-400">{parcel.drsId}{captain ? ` · ${captain.regNo}` : ''}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Location check</div>
              <div className={`mt-0.5 text-sm font-medium ${!pod ? 'text-slate-400' : pod.geoOk ? 'text-emerald-700' : 'text-amber-700'}`}>{!pod ? '—' : pod.geoOk ? 'At the drop address' : 'Away from address'}</div>
            </div>
            <div>
              <div className="text-xs text-slate-400">COD</div>
              <div className={`mt-0.5 text-sm font-medium ${short ? 'text-red-600' : 'text-slate-800'}`}>
                {parcel.cod ? `${rupee(pod?.codCollected ?? 0)} of ${rupee(parcel.cod)}` : 'Not applicable'}
              </div>
              {short > 0 && <div className="text-xs text-red-600">Short by {rupee(short)}</div>}
            </div>
          </div>
        </section>

        <section className="border-t border-slate-100 px-6 py-5">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Consignee</div>
          <div className="text-sm font-semibold text-slate-900">{parcel.consignee.name}</div>
          <div className="text-sm text-slate-600">{parcel.consignee.address}, {parcel.consignee.city} {parcel.consignee.pincode}</div>
          <div className="mt-1 text-xs text-slate-400">{parcel.clientName} · {parcel.boxes} boxes · {parcel.weightKg} kg</div>
        </section>

        <section className="border-t border-slate-100 px-6 py-5">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Timeline</div>
          <ul className="space-y-3">
            <TimelineRow done label="Delivered" when={fmtWhen(parcel.deliveredAt)} />
            <TimelineRow done={!!pod} label="POD captured" when={pod ? fmtWhen(pod.at) : ''} note={pod?.status === 'pending' ? 'Not synced yet' : ''} />
            <TimelineRow done={pod?.review === 'accepted' || pod?.review === 'rejected'} label={pod?.review === 'rejected' ? 'Rejected' : 'Reviewed and accepted'} when={pod?.reviewedAt ? fmtWhen(pod.reviewedAt) : pod?.rejection ? fmtWhen(pod.rejection.at) : ''} />
            <TimelineRow done={!!pod?.submission} label="Submitted to client" when={pod?.submission ? fmtWhen(pod.submission.at) : ''} note={pod?.submission ? `${pod.submission.mode} · ${pod.submission.ref}` : ''} />
          </ul>
        </section>

        <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 px-6 py-4">
          {stage === 'missing' && <button type="button" onClick={() => onAct('chase', [parcel.id])} className={btnPrimary}>Remind captain</button>}
          {stage === 'received' && (
            <>
              <button type="button" onClick={() => onAct('accept', [parcel.id])} className={btnPrimary}>Accept POD</button>
              <button type="button" onClick={() => onAct('reject', [parcel.id])} className={btnSecondary}>Reject</button>
            </>
          )}
          {stage === 'accepted' && (
            <>
              <button type="button" onClick={() => onAct('submit', [parcel.id])} className={btnPrimary}>Mark submitted to client</button>
              <button type="button" onClick={() => onAct('reject', [parcel.id])} className={btnSecondary}>Reject</button>
            </>
          )}
          {stage === 'rejected' && <button type="button" onClick={() => onAct('chase', [parcel.id])} className={btnPrimary}>Ask captain to re-capture</button>}
          {pod && (
            <button type="button" disabled title="POD download is coming soon" className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-400 opacity-60">
              <Icon name="download" className="h-4 w-4" />
              Download POD
            </button>
          )}
        </div>
      </aside>
    </div>
  )
}

function exportCsv(rows) {
  const head = ['Docket', 'Client', 'Consignee', 'Delivered', 'DRS', 'Captain', 'POD type', 'Received by', 'COD due', 'COD collected', 'Status']
  const lines = rows.map((p) => [
    p.id, p.clientName, p.consignee.name, new Date(p.deliveredAt).toLocaleString('en-IN'), p.drsId, captainOf(p),
    p.pod?.mode ?? '', p.pod?.receiver ?? '', p.cod || 0, p.pod?.codCollected ?? 0, POD_STAGE_LABEL[podStage(p)],
  ])
  const csv = [head, ...lines].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = 'pod-register.csv'
  a.click()
  URL.revokeObjectURL(a.href)
}

export default function POD() {
  const [params] = useSearchParams()
  const [, setTick] = useState(0)
  const refresh = () => setTick((t) => t + 1)
  const [tab, setTab] = useState('received')
  const [range, setRange] = useState('any')
  const [client, setClient] = useState([])
  const [hub, setHub] = useState([])
  const [captain, setCaptain] = useState([])
  const [mode, setMode] = useState([])
  const [age, setAge] = useState(null)
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(params.get('docket'))
  const [picked, setPicked] = useState([])
  const [dialog, setDialog] = useState(null)

  const all = deliveredAll()
  const q = query.trim().toLowerCase()
  const scoped = all.filter((p) => {
    if (client.length && !client.includes(p.clientName)) return false
    if (hub.length && !hub.includes(p.hubName)) return false
    if (captain.length && !captain.includes(captainOf(p))) return false
    if (mode.length && !(p.pod && mode.includes(p.pod.mode))) return false
    if (!inRange(p, range)) return false
    if (q && ![p.id, p.clientName, p.consignee.name, p.consignee.pincode, p.pod?.receiver, captainOf(p), p.drsId].join(' ').toLowerCase().includes(q)) return false
    return true
  })
  const inStages = (p, key) => TAB_STAGES[key].includes(podStage(p))
  const tabCount = (key) => scoped.filter((p) => inStages(p, key)).length
  const bucket = AGE_BUCKETS.find((b) => b[0] === age)
  let rows = scoped.filter((p) => tab === 'all' || inStages(p, tab))
  if (tab === 'pending' && bucket) rows = rows.filter((p) => bucket[2](podAgeDays(p)))
  rows = rows.sort((a, b) => (tab === 'pending' ? a.deliveredAt - b.deliveredAt : b.deliveredAt - a.deliveredAt))
  const selected = selectedId ? all.find((p) => p.id === selectedId) : null

  const stageN = (st) => all.filter((p) => podStage(p) === st).length
  const pendingAll = all.filter((p) => ['missing', 'sync'].includes(podStage(p)))
  const submittedAll = all.filter((p) => p.pod?.submission)
  const avgSubmitH = submittedAll.length ? Math.round(submittedAll.reduce((s, p) => s + (p.pod.submission.at - p.deliveredAt), 0) / submittedAll.length / 3600000) : 0
  const codShortN = all.filter((p) => codShort(p) > 0).length
  const receivedN = all.filter((p) => p.pod && podStage(p) !== 'sync').length

  const TABS = [['received', 'Received'], ['pending', 'Pending'], ['rejected', 'Rejected'], ['submitted', 'Submitted to client']]

  const pickedRows = picked.map((id) => all.find((p) => p.id === id)).filter(Boolean)
  const canAccept = pickedRows.length > 0 && pickedRows.every((p) => podStage(p) === 'received')
  const canSubmit = pickedRows.length > 0 && pickedRows.every((p) => podStage(p) === 'accepted')
  const canReject = pickedRows.length > 0 && pickedRows.every((p) => ['received', 'accepted'].includes(podStage(p)))
  const canChase = pickedRows.length > 0 && pickedRows.every((p) => ['missing', 'sync', 'rejected'].includes(podStage(p)))

  function act(kind, ids) {
    if (kind === 'accept') { reviewPod(ids, 'accept'); setPicked([]); refresh() }
    else if (kind === 'chase') { chasePod(ids); setPicked([]); refresh() }
    else setDialog({ kind, ids })
  }
  const toggle = (id) => setPicked((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))
  const allPicked = rows.length > 0 && rows.every((p) => picked.includes(p.id))

  return (
    <div className="mx-auto max-w-[1500px] space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <BackButton />
          <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">POD (Proof of Delivery)</h1>
          <p className="mt-0.5 text-xs text-slate-500">Which receipts are in, which are still pending, and which have gone back to the client.</p>
        </div>
        <button type="button" onClick={() => exportCsv(rows)} className={btnSecondary}>
          <Icon name="download" className="h-4 w-4" />
          Export CSV
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-7">
        <Kpi label="Delivered" value={all.length} dot="bg-slate-400" />
        <Kpi label="POD received" value={receivedN} dot="bg-sky-500" hint={`${all.length ? Math.round((receivedN / all.length) * 100) : 0}% of delivered`} />
        <Kpi label="POD pending" value={pendingAll.length} dot="bg-amber-500" hint={`${stageN('missing')} not uploaded · ${stageN('sync')} not synced`} />
        <Kpi label="Rejected" value={stageN('rejected')} dot="bg-rose-500" hint="Waiting for re-capture" />
        <Kpi label="To submit to client" value={stageN('accepted')} dot="bg-emerald-500" hint="Accepted, not yet sent" />
        <Kpi label="COD short" value={codShortN} dot="bg-red-500" hint="Collected less than due" />
        <Kpi label="Time to submit" value={`${avgSubmitH} hrs`} dot="bg-slate-400" hint="Delivery to client, average" />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-xl bg-slate-100 p-1 text-sm">
          {[...TABS, ['all', 'All']].map(([k, l]) => (
            <button key={k} type="button" onClick={() => { setTab(k); setPicked([]) }} className={`rounded-lg px-4 py-2 font-medium transition-colors ${tab === k ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500 hover:text-slate-700'}`}>
              {l} <span className="text-slate-400">({k === 'all' ? scoped.length : tabCount(k)})</span>
            </button>
          ))}
        </div>
        <select value={range} onChange={(e) => setRange(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 focus:outline focus:outline-2 focus:outline-brand-orange/40">
          {RANGES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <MultiSelect label="Client" value={client} onChange={setClient} options={opts(count(all, (r) => r.clientName))} />
        <MultiSelect label="Mini Hub" value={hub} onChange={setHub} options={opts(count(all, (r) => r.hubName))} />
        <MultiSelect label="Captain" value={captain} onChange={setCaptain} options={opts(count(all, captainOf))} />
        <MultiSelect label="POD type" value={mode} onChange={setMode} options={POD_MODES.map((m) => ({ value: m, label: m, count: all.filter((p) => p.pod?.mode === m).length }))} />
        <div className="relative ml-auto min-w-[240px] flex-1 sm:max-w-sm">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search docket, consignee, receiver, captain, DRS…"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40" />
        </div>
      </div>

      {tab === 'pending' && (
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <span className="text-xs text-slate-500">Pending for</span>
          {AGE_BUCKETS.map(([k, l, fn]) => {
            const n = scoped.filter((p) => inStages(p, 'pending') && fn(podAgeDays(p))).length
            return (
              <button key={k} type="button" onClick={() => setAge(age === k ? null : k)}
                className={`rounded-lg border px-3 py-1.5 font-medium transition-colors ${age === k ? 'border-brand-orange bg-orange-50 text-slate-900' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'} ${k === '4+' && n ? 'text-red-600' : ''}`}>
                {l} <span className="text-slate-400">({n})</span>
              </button>
            )
          })}
        </div>
      )}

      {picked.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm">
          <span className="font-medium text-slate-800">{picked.length} selected</span>
          <span className="mx-1 h-4 w-px bg-slate-200" />
          {canAccept && <button type="button" onClick={() => act('accept', picked)} className="font-medium text-emerald-700 hover:underline">Accept</button>}
          {canReject && <button type="button" onClick={() => act('reject', picked)} className="font-medium text-rose-700 hover:underline">Reject</button>}
          {canSubmit && <button type="button" onClick={() => act('submit', picked)} className="font-medium text-brand-orange-dark hover:underline">Mark submitted to client</button>}
          {canChase && <button type="button" onClick={() => act('chase', picked)} className="font-medium text-brand-orange-dark hover:underline">Remind captain</button>}
          {!canAccept && !canReject && !canSubmit && !canChase && <span className="text-xs text-slate-400">Pick PODs in the same stage to act on them together.</span>}
          <button type="button" onClick={() => setPicked([])} className="ml-auto text-xs text-slate-400 hover:text-slate-700">Clear</button>
        </div>
      )}

      <div className={`${card} overflow-hidden`}>
        <div className="max-h-[calc(100vh-400px)] min-h-[200px] overflow-auto">
          <table className="w-full min-w-[1150px] border-collapse">
            <thead>
              <tr>
                <th className={`${th} w-8`}>
                  <input type="checkbox" checked={allPicked} onChange={() => setPicked(allPicked ? [] : rows.map((p) => p.id))} aria-label="Select all" />
                </th>
                <th className={th}>Docket / AWB</th>
                <th className={th}>Client</th>
                <th className={th}>Consignee</th>
                <th className={th}>Delivered</th>
                <th className={th}>Captain</th>
                <th className={th}>POD type</th>
                <th className={th}>Received by</th>
                <th className={th}>COD</th>
                <th className={th}>Location</th>
                <th className={th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const st = podStage(p)
                const days = podAgeDays(p)
                const late = (st === 'missing' || st === 'sync') && days >= 4
                const short = codShort(p)
                return (
                  <tr key={p.id} onClick={() => setSelectedId(p.id)} className="cursor-pointer border-t border-slate-100 transition-colors hover:bg-slate-50/70">
                    <td className={td} onClick={(e) => e.stopPropagation()}>
                      <input type="checkbox" checked={picked.includes(p.id)} onChange={() => toggle(p.id)} aria-label={`Select ${p.id}`} />
                    </td>
                    <td className={`${td} font-medium text-slate-900`}>{p.id}</td>
                    <td className={td}>{p.clientName}</td>
                    <td className={td}>
                      <div className="font-medium text-slate-800">{p.consignee.name}</div>
                      <div className="text-xs text-slate-400">{p.consignee.pincode} · {p.consignee.city}</div>
                    </td>
                    <td className={`${td} whitespace-nowrap`}>
                      {fmtDay(dayOf(p.deliveredAt))}, {new Date(p.deliveredAt).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })}
                      {(st === 'missing' || st === 'sync') && <div className={`text-xs ${late ? 'font-medium text-red-600' : 'text-slate-400'}`}>{ageLabel(days)} without POD</div>}
                    </td>
                    <td className={td}>{captainOf(p)}<div className="text-xs text-slate-400">{p.drsId}</div></td>
                    <td className={td}>{p.pod?.mode ?? <span className="text-slate-300">—</span>}</td>
                    <td className={td}>
                      {p.pod ? <>{p.pod.receiver}<div className={`text-xs ${p.pod.relation === 'Self' ? 'text-slate-400' : 'text-amber-700'}`}>{p.pod.relation}</div></> : <span className="text-slate-300">—</span>}
                    </td>
                    <td className={`${td} whitespace-nowrap`}>
                      {p.cod ? (
                        <>
                          <div className={short ? 'font-medium text-red-600' : ''}>{rupee(p.pod?.codCollected ?? 0)} / {rupee(p.cod)}</div>
                          {short > 0 && <div className="text-xs text-red-600">Short {rupee(short)}</div>}
                        </>
                      ) : <span className="text-slate-300">—</span>}
                    </td>
                    <td className={`${td} whitespace-nowrap`}>
                      {p.pod ? <span className={p.pod.geoOk ? 'text-emerald-700' : 'text-amber-700'}>{p.pod.geoOk ? 'At address' : 'Away'}</span> : <span className="text-slate-300">—</span>}
                    </td>
                    <td className={td}>
                      <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium ${POD_STAGE_BADGE[st]}`}>{POD_STAGE_LABEL[st]}</span>
                      {st === 'rejected' && <div className="mt-0.5 text-xs text-slate-400">{p.pod.rejection.reason}</div>}
                      {st === 'submitted' && <div className="mt-0.5 text-xs text-slate-400">{p.pod.submission.mode} · {p.pod.submission.ref}</div>}
                    </td>
                  </tr>
                )
              })}
              {rows.length === 0 && <tr><td colSpan={11} className="px-6 py-14 text-center text-sm text-slate-400">No PODs match.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-slate-400">PODs older than 3 days without a receipt are flagged in red — they hold up the client invoice. <Link to="/delivery-module/dashboard" className="font-medium text-brand-orange-dark hover:underline">Open Delivery Dashboard</Link></p>

      {selected && <PodDrawer parcel={selected} onClose={() => setSelectedId(null)} onAct={(k, ids) => { act(k, ids); refresh() }} />}
      {dialog?.kind === 'reject' && <RejectDialog ids={dialog.ids} onClose={() => setDialog(null)} onDone={() => { setDialog(null); setPicked([]); refresh() }} />}
      {dialog?.kind === 'submit' && <SubmitDialog ids={dialog.ids} onClose={() => setDialog(null)} onDone={() => { setDialog(null); setPicked([]); refresh() }} />}
    </div>
  )
}
