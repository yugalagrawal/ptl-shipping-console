import BackButton from '../../components/BackButton.jsx'
import { Fragment, useEffect, useRef, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import { card, pill, thCls, tdCls, rowCls, btnPrimary, btnSecondary } from '../../components/ui.js'
import {
  PARCELS_SEED, DELIVERY_STATUS, DELIVERY_STATUS_LABEL, DELIVERY_STATUS_BADGE, MINI_HUBS, DRS_SEED, DRS_STATUS, suggestDrsGroups, generateDrs,
  MIN_PARCELS_TO_SUGGEST, MAX_STOPS_PER_DRS, DELIVERY_FLEET, DELIVERY_VEHICLE_STATUS, sortStops,
} from '../../data/deliveries.js'

function findParcel(id) {
  return PARCELS_SEED.find((p) => p.id === id)
}
function weightOf(ids) {
  return ids.reduce((sum, id) => sum + (findParcel(id)?.weightKg ?? 0), 0)
}

// Local (not UTC) date string — matches the same convention Create Parcel's
// own toLocalDateStr uses, so "today" here can't drift a day off in IST.
function localDateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
function addDays(dateStr, n) {
  const d = new Date(`${dateStr}T00:00:00`)
  d.setDate(d.getDate() + n)
  return localDateStr(d)
}
// Exhaustive-ish search — one text box matches against every identifier a
// supervisor might actually be handed (a DRS no., a parcel ID, a client
// name, a vehicle reg no.) rather than requiring a specific field to search.
function matchesQuery(haystackParts, query) {
  if (!query.trim()) return true
  const haystack = haystackParts.filter(Boolean).join(' ').toLowerCase()
  return haystack.includes(query.trim().toLowerCase())
}
function parcelMatches(p, query) {
  return matchesQuery([p.id, p.clientName, p.consignee?.name, p.consignee?.pincode, p.consignee?.city, p.hubName], query)
}
function draftMatches(draft, query) {
  const vehicle = DELIVERY_FLEET.find((v) => v.id === draft.vehicleId)
  const parcels = draft.parcelIds.map(findParcel).filter(Boolean)
  return matchesQuery(
    [draft.hubName, draft.hubCity, vehicle?.regNo, vehicle?.driverName, ...parcels.flatMap((p) => [p.id, p.clientName])],
    query,
  )
}
function drsMatches(drs, query) {
  const parcels = drs.parcelIds.map(findParcel).filter(Boolean)
  return matchesQuery(
    [drs.id, drs.hubName, drs.vehicleLabel, drs.driverName, ...parcels.flatMap((p) => [p.id, p.clientName])],
    query,
  )
}

const DRS_STATUS_LABEL = { [DRS_STATUS.GENERATED]: 'Not started', [DRS_STATUS.IN_PROGRESS]: 'In progress', [DRS_STATUS.COMPLETED]: 'Completed' }
const DRS_STATUS_BADGE = { [DRS_STATUS.GENERATED]: 'bg-sky-50 text-sky-700', [DRS_STATUS.IN_PROGRESS]: 'bg-violet-50 text-violet-700', [DRS_STATUS.COMPLETED]: 'bg-emerald-50 text-emerald-700' }

function utilizationBarColor(pct) {
  if (pct > 100) return 'bg-rose-500'
  if (pct >= 80) return 'bg-amber-500'
  return 'bg-emerald-500'
}
function utilizationTextColor(pct) {
  if (pct > 100) return 'text-rose-500'
  if (pct >= 80) return 'text-amber-600'
  return 'text-emerald-600'
}

function Kpi({ label, value, dot }) {
  return (
    <div className={`p-4 ${card}`}>
      <div className="flex items-center gap-2">
        <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
        <span className="text-xs font-medium text-slate-500">{label}</span>
      </div>
      <div className="mt-2 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">{value}</div>
    </div>
  )
}

function EmptyState({ icon, title, subtitle }) {
  return (
    <div className={`flex flex-col items-center gap-2 p-10 text-center ${card}`}>
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-orange/10">
        <Icon name={icon} className="h-5 w-5 text-brand-orange-dark" />
      </div>
      <p className="font-medium text-slate-700">{title}</p>
      {subtitle && <p className="max-w-sm text-sm text-slate-400">{subtitle}</p>}
    </div>
  )
}

// Search-and-select filter popover that lives inside a column header — pick
// any number of values (e.g. Parcel City → "Mumbai") to narrow the table.
// Closes on outside click (a plain full-page overlay gets clipped by any
// overflow-hidden ancestor in this app, so this uses the more robust
// mousedown-outside-the-ref pattern instead).
function ColumnFilter({ label, options, selected, onChange }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  const q = query.trim().toLowerCase()
  const filteredOptions = options.filter((o) => !q || o.toLowerCase().includes(q))
  const active = selected.size > 0

  function toggleOption(opt) {
    const next = new Set(selected)
    if (next.has(opt)) next.delete(opt)
    else next.add(opt)
    onChange(next)
  }

  return (
    <span ref={ref} className="relative inline-block normal-case">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`ml-1 inline-flex items-center gap-0.5 rounded px-1 py-0.5 align-middle text-[10px] font-bold ${active ? 'bg-brand-orange/15 text-brand-orange-dark' : 'text-slate-300 hover:text-slate-500'}`}
        title={`Filter by ${label}`}
      >
        <Icon name="chevron" className="h-3 w-3" />
        {active && selected.size}
      </button>
      {open && (
        <div className="absolute left-0 top-full z-20 mt-1 w-52 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
          <div className="border-b border-slate-100 p-2">
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search ${label}…`}
              className="w-full rounded-md border border-slate-200 px-2 py-1 text-xs font-normal text-slate-700 focus:outline-none"
            />
          </div>
          <div className="max-h-52 overflow-y-auto py-1">
            {filteredOptions.length === 0 && <div className="px-3 py-2 text-xs font-normal text-slate-400">No matches</div>}
            {filteredOptions.map((opt) => (
              <label key={opt} className="flex items-center gap-2 px-3 py-1.5 text-xs font-normal text-slate-600 hover:bg-slate-50">
                <input type="checkbox" checked={selected.has(opt)} onChange={() => toggleOption(opt)} className="h-3.5 w-3.5 shrink-0 rounded border-slate-300 accent-brand-orange" />
                <span className="truncate">{opt}</span>
              </label>
            ))}
          </div>
          {active && (
            <button
              type="button"
              onClick={() => { onChange(new Set()); setQuery('') }}
              className="block w-full border-t border-slate-100 px-3 py-1.5 text-left text-xs font-medium text-rose-500 hover:bg-rose-50"
            >
              Clear filter
            </button>
          )}
        </div>
      )}
    </span>
  )
}

const WEEKDAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

// Weeks-of-cells matrix for one calendar month — leading/trailing cells
// (days from the neighboring months needed to fill whole weeks) are null.
function monthMatrix(year, month) {
  const firstDow = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const cells = [...Array(firstDow).fill(null), ...Array(daysInMonth).fill(0).map((_, i) => localDateStr(new Date(year, month, i + 1)))]
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

// Single-trigger date-range picker: one calendar-icon button that opens a
// popover holding ONE calendar grid — click a day to start the range, click
// another to set the end (earlier click wins as start automatically),
// instead of two separate date fields sitting in the toolbar.
function DateRangeControl({ start, end, onChange, label = 'Date range', minDate }) {
  const [open, setOpen] = useState(false)
  const [viewDate, setViewDate] = useState(() => new Date((start || end || minDate || localDateStr(new Date())) + 'T00:00:00'))
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    function handleClick(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [open])

  const active = Boolean(start || end)
  const summary = start && end ? (start === end ? start : `${start} → ${end}`) : start ? `From ${start}` : end ? `Until ${end}` : label

  function pickDay(dateStr) {
    if (minDate && dateStr < minDate) return
    if (!start || (start && end)) {
      onChange(dateStr, '')
    } else if (dateStr < start) {
      onChange(dateStr, start)
    } else {
      onChange(start, dateStr)
    }
  }

  const weeks = monthMatrix(viewDate.getFullYear(), viewDate.getMonth())

  return (
    <span ref={ref} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${active ? 'border-brand-orange/40 bg-brand-orange/10 text-brand-orange-dark' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
      >
        {summary}
      </button>
      {open && (
        <div className="absolute left-0 top-full z-20 mt-1 w-64 rounded-lg border border-slate-200 bg-white p-3 shadow-lg">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1))} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
              <Icon name="chevron" className="h-3.5 w-3.5 rotate-90" />
            </button>
            <span className="text-xs font-semibold text-slate-700">{viewDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</span>
            <button type="button" onClick={() => setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1))} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
              <Icon name="chevron" className="h-3.5 w-3.5 -rotate-90" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-y-1 text-center">
            {WEEKDAY_LABELS.map((w, i) => (
              <span key={i} className="text-[10px] font-medium text-slate-400">{w}</span>
            ))}
            {weeks.map((week, wi) => week.map((dateStr, di) => {
              if (!dateStr) return <span key={`${wi}-${di}`} />
              const inRange = start && end && dateStr >= start && dateStr <= end
              const isEdge = dateStr === start || dateStr === end
              const disabled = minDate && dateStr < minDate
              return (
                <button
                  key={dateStr}
                  type="button"
                  disabled={disabled}
                  onClick={() => pickDay(dateStr)}
                  className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full text-xs transition-colors ${
                    disabled ? 'cursor-not-allowed text-slate-300' : isEdge ? 'bg-brand-orange text-white font-semibold' : inRange ? 'bg-brand-orange/15 text-brand-orange-dark' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {Number(dateStr.slice(-2))}
                </button>
              )
            }))}
          </div>
          {active && (
            <button
              type="button"
              onClick={() => { onChange('', ''); setOpen(false) }}
              className="mt-2 block w-full border-t border-slate-100 pt-2 text-left text-xs font-medium text-rose-500 hover:text-rose-600"
            >
              Clear dates
            </button>
          )}
        </div>
      )}
    </span>
  )
}

// Type-to-filter "Move to" picker for the bulk-select bar below — "Unassigned
// Parcels" always stays pinned at the top (in its own rose color, since it's
// a different kind of destination than a sibling DRS) regardless of what's
// typed; only the DRS/vehicle options below it get filtered by the query.
function MoveToDropdown({ siblingDrafts, movingWeightKg, onUnassign, onMove }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const q = query.trim().toLowerCase()
  const filteredSiblings = siblingDrafts.filter((d) => {
    if (!q) return true
    const v = DELIVERY_FLEET.find((row) => row.id === d.vehicleId)
    return `${d.hubName} ${v?.regNo ?? ''} ${v?.type ?? ''} ${v?.driverName ?? ''}`.toLowerCase().includes(q)
  })

  return (
    <div className="relative">
      <input
        value={query}
        onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        placeholder="Move to…"
        className="w-36 rounded-md border-0 bg-white px-2 py-1 text-xs font-medium text-slate-600 shadow-soft focus:outline focus:outline-2 focus:outline-brand-orange/40"
      />
      {open && (
        <div className="absolute left-0 top-full z-10 mt-1 max-h-64 w-72 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => { onUnassign(); setQuery(''); setOpen(false) }}
            className="block w-full px-3 py-1.5 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
          >
            Unassigned Parcels
          </button>
          {filteredSiblings.length > 0 && <div className="my-1 border-t border-slate-100" />}
          {filteredSiblings.map((d) => {
            const v = DELIVERY_FLEET.find((row) => row.id === d.vehicleId)
            const projectedWeight = d.totalEstWeightKg + movingWeightKg
            const pct = v ? Math.round((projectedWeight / v.capacityKg) * 100) : null
            const wontFit = v && projectedWeight > v.capacityKg
            return (
              <button
                key={d.tempId}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => { onMove(d.tempId); setQuery(''); setOpen(false) }}
                className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-xs hover:bg-slate-50"
                title={wontFit ? "Selected parcels' weight exceeds this vehicle's remaining capacity" : undefined}
              >
                <span className="min-w-0 truncate text-slate-600">
                  {v ? `${v.regNo} · ${v.driverName}` : 'No vehicle'}
                  <span className="text-slate-400"> · {d.hubName}</span>
                </span>
                {v && (
                  <span className={`shrink-0 font-semibold ${wontFit ? 'text-rose-600' : utilizationTextColor(pct)}`}>
                    {pct}%
                  </span>
                )}
              </button>
            )
          })}
          {q && filteredSiblings.length === 0 && <div className="px-3 py-1.5 text-xs text-slate-400">No matching DRS</div>}
        </div>
      )}
    </div>
  )
}

// Button-triggered version of the same type-to-filter picker — used from
// Unassigned Parcels, where there's no "current draft" to move out of, just
// one or more ungrouped parcels to assign straight into a DRS/vehicle.
function AssignDropdown({ drafts, movingWeightKg, onAssign, label = 'Assign', disabled = false }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const q = query.trim().toLowerCase()
  const filtered = drafts.filter((d) => {
    if (!q) return true
    const v = DELIVERY_FLEET.find((row) => row.id === d.vehicleId)
    return `${d.hubName} ${v?.regNo ?? ''} ${v?.type ?? ''} ${v?.driverName ?? ''}`.toLowerCase().includes(q)
  })

  return (
    <div className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={disabled}
        className={`${btnPrimary} px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-40`}
      >
        {label}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-10 mt-1 w-72 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg">
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            placeholder="Search DRS / vehicle…"
            className="w-full border-b border-slate-100 px-3 py-2 text-xs text-slate-700 focus:outline-none"
          />
          <div className="max-h-56 overflow-y-auto py-1">
            {filtered.length === 0 && (
              <div className="px-3 py-2 text-xs text-slate-400">{drafts.length === 0 ? 'No run sheets suggested yet' : 'No matching DRS'}</div>
            )}
            {filtered.map((d) => {
              const v = DELIVERY_FLEET.find((row) => row.id === d.vehicleId)
              const projectedWeight = d.totalEstWeightKg + movingWeightKg
              const pct = v ? Math.round((projectedWeight / v.capacityKg) * 100) : null
              const wontFit = v && projectedWeight > v.capacityKg
              return (
                <button
                  key={d.tempId}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => { onAssign(d.tempId); setQuery(''); setOpen(false) }}
                  className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-left text-xs hover:bg-slate-50"
                  title={wontFit ? "Selected parcels' weight exceeds this vehicle's remaining capacity" : undefined}
                >
                  <span className="min-w-0 truncate text-slate-600">
                    {v ? `${v.regNo} · ${v.driverName}` : 'No vehicle'}
                    <span className="text-slate-400"> · {d.hubName}</span>
                  </span>
                  {v && (
                    <span className={`shrink-0 font-semibold ${wontFit ? 'text-rose-600' : utilizationTextColor(pct)}`}>
                      {pct}%
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

// Generating locks the draft in — Pending DRS's local add/remove/swap-vehicle
// edits stop being possible once it becomes an Active DRS row — and it's the
// moment the vehicle/driver actually gets assigned to the run, so this asks
// for a final confirmation rather than generating on a single click.
function GenerateConfirmModal({ draft, vehicle, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-soft">
        <h3 className="text-base font-semibold text-slate-900">Generate this run sheet?</h3>
        <p className="mt-2 text-sm text-slate-500">
          Once generated, this DRS can't be edited further{vehicle ? <> and <span className="font-medium text-slate-700">{vehicle.driverName} ({vehicle.regNo})</span> will be assigned to this DRS</> : ''}. Are you sure?
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onCancel} className={btnSecondary}>
            Cancel
          </button>
          <button type="button" onClick={() => onConfirm(draft)} className={btnPrimary}>
            Generate
          </button>
        </div>
      </div>
    </div>
  )
}

// Manual alternative to the auto-suggestion — pick any unassigned parcels
// (even across hubs, e.g. for a milk-run) and a vehicle, straight into a new
// Pending DRS draft. Always available above the tabs, not gated by
// suggestDrsGroups' MIN_PARCELS_TO_SUGGEST threshold.
function CreateDrsModal({ poolParcels, availableVehicles, onClose, onCreate }) {
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState(() => new Set())
  const filtered = poolParcels.filter((p) => parcelMatches(p, query))
  const selectedWeightKg = weightOf([...selected])

  function toggle(id) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  function toggleAll() {
    setSelected((prev) => (prev.size === filtered.length ? new Set() : new Set(filtered.map((p) => p.id))))
  }

  // AssignDropdown just needs {tempId, totalEstWeightKg, vehicleId, hubName}
  // per option — a vehicle with 0kg already loaded fits that shape exactly,
  // so the same searchable/color-coded picker works here unchanged.
  const vehicleOptions = availableVehicles.map((v) => ({ tempId: v.id, totalEstWeightKg: 0, vehicleId: v.id, hubName: v.city }))

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 p-4">
      <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-soft">
        <div className="flex items-center justify-between rounded-t-2xl border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-slate-900">Create New DRS</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-slate-100 p-4">
          <div className="relative">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search unassigned parcels…"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline focus:outline-2 focus:outline-brand-orange/40"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">No unassigned parcels match.</p>
          ) : (
            <div className="space-y-1.5">
              <label className="flex items-center gap-2 px-1 pb-1 text-xs font-medium text-slate-500">
                <input type="checkbox" checked={selected.size === filtered.length} onChange={toggleAll} className="h-3.5 w-3.5 rounded border-slate-300 accent-brand-orange" />
                Select all ({filtered.length})
              </label>
              {filtered.map((p) => (
                <label key={p.id} className="flex items-center gap-2.5 rounded-lg bg-slate-50/60 px-3 py-2 text-sm">
                  <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggle(p.id)} className="h-3.5 w-3.5 shrink-0 rounded border-slate-300 accent-brand-orange" />
                  <span className="min-w-0">
                    <span className="font-medium text-slate-700">{p.id}</span>
                    <span className="ml-2 text-xs text-slate-400">{p.clientName} · {p.hubName} · {p.weightKg} kg</span>
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 rounded-b-2xl border-t border-slate-100 px-5 py-3.5">
          <span className="text-xs text-slate-500">{selected.size} parcel{selected.size === 1 ? '' : 's'} selected · {selectedWeightKg.toLocaleString('en-IN')} kg</span>
          <AssignDropdown
            drafts={vehicleOptions}
            movingWeightKg={selectedWeightKg}
            label="Select vehicle & create"
            disabled={selected.size === 0}
            onAssign={(vehicleId) => onCreate(vehicleId, [...selected])}
          />
        </div>
      </div>
    </div>
  )
}

// A supervisor's editable draft-batching row — suggestDrsGroups() (data/
// drs.js) proposes runs (group by destination Mini Hub, chunk by vehicle capacity and stops, order by pincode);
// collapsed it reads like the Active DRS table (same columns, a "Draft"
// status instead of "Generated") so both tabs feel like one continuous flow.
// "Modify" expands the actual edit surface — swap vehicle, multi-select
// parcels to move to Unassigned or a sibling draft, add parcels back in from
// Unassigned — everything stays local until "Generate DRS" persists it for
// real. "Delete" drops the whole draft — its parcels simply stop being
// placed in any draft, so they reappear in Unassigned Parcels automatically.
function DraftRow({ draft, isOpen, siblingDrafts, onToggle, onRemoveParcel, onAddParcel, onDelete, onGenerate, onBulkUnassign, onBulkMove, poolParcels }) {
  const vehicle = DELIVERY_FLEET.find((v) => v.id === draft.vehicleId)
  const pct = vehicle ? Math.round((draft.totalEstWeightKg / vehicle.capacityKg) * 100) : 0
  const overCapacity = vehicle && draft.totalEstWeightKg > vehicle.capacityKg
  const addablePool = poolParcels.filter((p) => p.hubId === draft.hubId)
  const parcels = sortStops(draft.parcelIds.map(findParcel).filter(Boolean))
  const overStops = parcels.length > MAX_STOPS_PER_DRS
  const canGenerate = !!draft.vehicleId && draft.parcelIds.length > 0 && !overCapacity

  const [selected, setSelected] = useState(() => new Set())
  const selectedCount = selected.size
  function toggleSelected(id) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  function toggleSelectAll() {
    setSelected((prev) => (prev.size === parcels.length ? new Set() : new Set(parcels.map((p) => p.id))))
  }
  function clearSelection() {
    setSelected(new Set())
  }

  return (
    <Fragment>
      <tr className={`${rowCls} cursor-pointer`} onClick={onToggle}>
        <td className={`${tdCls} font-medium text-slate-800`}>
          {draft.hubName}
          <span className="ml-1.5 text-xs font-normal text-slate-400">{draft.hubCity} · {draft.parcelIds.length} parcel{draft.parcelIds.length === 1 ? '' : 's'}</span>
        </td>
        <td className={tdCls}>
          {vehicle ? (
            <>
              <div className="font-medium text-slate-700">{vehicle.driverName}</div>
              <div className="text-xs text-slate-400">{vehicle.regNo} · {vehicle.type}</div>
            </>
          ) : (
            <span className="text-xs font-medium text-rose-500">No vehicle available</span>
          )}
        </td>
        <td className={`${tdCls} min-w-[140px]`}>
          {vehicle ? (
            <>
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${utilizationBarColor(pct)}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                </div>
                <span className={`text-xs font-semibold ${utilizationTextColor(pct)}`}>{pct}%</span>
              </div>
              <div className="mt-0.5 text-xs text-slate-400">{draft.totalEstWeightKg.toLocaleString('en-IN')} / {vehicle.capacityKg.toLocaleString('en-IN')} kg</div>
              {overCapacity && <div className="text-xs font-medium text-rose-500">Over capacity</div>}
            </>
          ) : (
            <span className="text-xs text-slate-400">{draft.totalEstWeightKg.toLocaleString('en-IN')} kg</span>
          )}
        </td>
        <td className={`${tdCls} text-right`}>
          <div className="flex items-center justify-end gap-2.5">
            <button type="button" onClick={(e) => { e.stopPropagation(); onToggle() }} className="text-xs font-medium text-slate-500 hover:text-brand-orange-dark">
              Modify
            </button>
            <button type="button" onClick={(e) => { e.stopPropagation(); onDelete() }} className="text-xs font-medium text-slate-400 hover:text-rose-500">
              Delete
            </button>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); onGenerate(draft) }}
              disabled={!canGenerate}
              className={`${btnPrimary} px-3 py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-40`}
            >
              Generate
            </button>
          </div>
        </td>
      </tr>
      {isOpen && (
        <tr className="border-t border-slate-100 bg-slate-50/60">
          <td colSpan={4} className="space-y-3 px-5 py-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                {parcels.length > 0 && (
                  <label className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                    <input type="checkbox" checked={selectedCount === parcels.length} onChange={toggleSelectAll} className="h-3.5 w-3.5 rounded border-slate-300 accent-brand-orange" />
                    Select all
                  </label>
                )}
                {selectedCount > 0 && (
                  <div className="flex flex-wrap items-center gap-2 rounded-lg bg-brand-orange/10 px-2.5 py-1">
                    <span className="text-xs font-semibold text-brand-orange-dark">{selectedCount} selected</span>
                    <MoveToDropdown
                      siblingDrafts={siblingDrafts}
                      movingWeightKg={weightOf([...selected])}
                      onUnassign={() => { onBulkUnassign(draft.tempId, [...selected]); clearSelection() }}
                      onMove={(targetTempId) => { onBulkMove(draft.tempId, targetTempId, [...selected]); clearSelection() }}
                    />
                  </div>
                )}
              </div>

              {overStops && <p className="text-xs font-medium text-amber-600">{parcels.length} stops — a captain can usually finish {MAX_STOPS_PER_DRS} per run.</p>}
              {parcels.map((p, i) => (
                <label key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-1.5 text-sm shadow-soft">
                  <span className="flex min-w-0 items-center gap-2">
                    <input type="checkbox" checked={selected.has(p.id)} onChange={() => toggleSelected(p.id)} className="h-3.5 w-3.5 shrink-0 rounded border-slate-300 accent-brand-orange" />
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-500">{i + 1}</span>
                    <span className="min-w-0">
                      <span className="font-medium text-slate-700">{p.id}</span>
                      <span className="ml-2 text-xs text-slate-400">{p.consignee.name} · {p.consignee.pincode} {p.consignee.city} · {p.weightKg} kg{p.cod ? ` · COD ₹${p.cod.toLocaleString('en-IN')}` : ''}{p.scheduledTime ? ` · ${p.scheduledTime}` : ''}</span>
                    </span>
                  </span>
                  <button type="button" onClick={() => onRemoveParcel(draft.tempId, p.id)} className="shrink-0 text-slate-400 hover:text-rose-500">
                    <Icon name="close" className="h-3.5 w-3.5" />
                  </button>
                </label>
              ))}
              {parcels.length === 0 && <p className="text-xs text-slate-400">No parcels left in this draft.</p>}
            </div>

            {addablePool.length > 0 && (
              <select
                value=""
                onChange={(e) => e.target.value && onAddParcel(draft.tempId, e.target.value)}
                className="w-full max-w-md appearance-none rounded-lg border border-dashed border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-600 focus:outline focus:outline-2 focus:outline-brand-orange/40"
              >
                <option value="">+ Add a parcel from {draft.hubName}…</option>
                {addablePool.map((p) => (
                  <option key={p.id} value={p.id}>{p.id} — {p.clientName} · {p.weightKg} kg</option>
                ))}
              </select>
            )}
          </td>
        </tr>
      )}
    </Fragment>
  )
}

// One row per generated DRS, styled as a compact table (DRS No. / Parcels /
// Client / Captain & Vehicle / Weight / Status) so a long list of run sheets
// scans at a glance — row expands to the individual parcels. No edit action:
// once generated a DRS is locked (see GenerateConfirmModal's copy).
function ActiveDrsRow({ drs, isOpen, onToggle }) {
  const parcels = sortStops(drs.parcelIds.map(findParcel).filter(Boolean))
  const delivered = parcels.filter((p) => p.status === DELIVERY_STATUS.DELIVERED).length
  const exceptions = parcels.filter((p) => p.status === DELIVERY_STATUS.EXCEPTION).length
  const totalWeight = weightOf(drs.parcelIds)
  const clientNames = [...new Set(parcels.map((p) => p.clientName))]
  const clientLabel = clientNames.length === 0 ? '—' : clientNames.length === 1 ? clientNames[0] : `${clientNames[0]} +${clientNames.length - 1} more`

  return (
    <Fragment>
      <tr className={`${rowCls} cursor-pointer`} onClick={onToggle}>
        <td className={`${tdCls} font-medium text-slate-800`}>{drs.id}</td>
        <td className={tdCls}>
          <span className="text-slate-700">{drs.hubName}</span>
          <span className="ml-1.5 text-xs text-slate-400">{drs.parcelIds.length} parcel{drs.parcelIds.length === 1 ? '' : 's'}</span>
        </td>
        <td className={tdCls}>{clientLabel}</td>
        <td className={tdCls}>
          <div className="font-medium text-slate-700">{drs.driverName ?? 'Unassigned'}</div>
          <div className="text-xs text-slate-400">{drs.vehicleLabel}</div>
        </td>
        <td className={tdCls}>{totalWeight.toLocaleString('en-IN')} kg</td>
        <td className={tdCls}>
          <span className={`${pill} ${DRS_STATUS_BADGE[drs.status]}`}>{DRS_STATUS_LABEL[drs.status]}</span>
          <div className="mt-1 text-xs text-slate-400">
            {delivered}/{parcels.length} delivered{exceptions > 0 && <span className="font-medium text-rose-500"> · {exceptions} exception{exceptions === 1 ? '' : 's'}</span>}
          </div>
        </td>
        <td className={`${tdCls} text-right`}>
          <div className="flex items-center justify-end gap-3">
            <Icon name="chevron" className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
          </div>
        </td>
      </tr>
      {isOpen && (
        <tr className="border-t border-slate-100 bg-slate-50/60">
          <td colSpan={7} className="space-y-4 px-6 py-5">
            <div className="space-y-1.5">
              {parcels.map((p, i) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3.5 py-2.5 text-sm shadow-soft">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-semibold text-slate-500">{i + 1}</span>
                    <div className="min-w-0">
                      <span className="font-medium text-slate-700">{p.id}</span>
                      <span className="ml-2 text-xs text-slate-400">{p.consignee.name} · {p.consignee.pincode} {p.consignee.city} · {p.boxes} box{p.boxes === 1 ? '' : 'es'} · {p.weightKg} kg{p.cod ? ` · COD ₹${p.cod.toLocaleString('en-IN')}` : ''}</span>
                      {p.status === DELIVERY_STATUS.EXCEPTION && p.exception && <div className="text-xs font-medium text-rose-500">{p.exception.reason}</div>}
                    </div>
                  </div>
                  <span className={`${pill} ${DELIVERY_STATUS_BADGE[p.status]}`}>{DELIVERY_STATUS_LABEL[p.status]}</span>
                </div>
              ))}
            </div>
          </td>
        </tr>
      )}
    </Fragment>
  )
}

export default function DRS() {
  const [tab, setTab] = useState('pending')
  const [drafts, setDrafts] = useState(() => suggestDrsGroups(PARCELS_SEED))
  const [drsList, setDrsList] = useState(DRS_SEED)
  const [expandedDrsId, setExpandedDrsId] = useState(null)
  const [expandedDraftId, setExpandedDraftId] = useState(null)
  const [search, setSearch] = useState('')
  const [selectedUnassigned, setSelectedUnassigned] = useState(() => new Set())
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [confirmingDraft, setConfirmingDraft] = useState(null)
  const todayStr = localDateStr(new Date())
  // Unassigned Parcels' calendar: Breached (scheduled date already passed) is
  // its own toggle since it needs the red-alert treatment; any other date
  // need (today, a single day, a span) is just a from/to range — typing
  // either bound switches into range mode, Breached clears it.
  const [unassignedDateMode, setUnassignedDateMode] = useState('all')
  const [unassignedRangeStart, setUnassignedRangeStart] = useState('')
  const [unassignedRangeEnd, setUnassignedRangeEnd] = useState('')
  // Pending DRS's calendar: same Today-chip + single-calendar-range pattern
  // as Unassigned Parcels, filtering drafts by any parcel's scheduled date
  // falling inside the chosen range.
  const [pendingDateFilter, setPendingDateFilter] = useState('all')
  const [pendingRangeStart, setPendingRangeStart] = useState('')
  const [pendingRangeEnd, setPendingRangeEnd] = useState('')
  const [filters, setFilters] = useState({
    unassigned: { city: new Set(), hub: new Set() },
    pending: { hub: new Set(), vehicle: new Set() },
    active: { hub: new Set(), client: new Set(), vehicle: new Set() },
  })
  function setColumnFilter(tabKey, column, newSet) {
    setFilters((prev) => ({ ...prev, [tabKey]: { ...prev[tabKey], [column]: newSet } }))
  }

  const placedIds = new Set(drafts.flatMap((d) => d.parcelIds))
  const poolParcels = PARCELS_SEED.filter((p) => p.status === DELIVERY_STATUS.AT_HUB && !placedIds.has(p.id))
  const usedVehicleIds = new Set(drafts.map((d) => d.vehicleId).filter(Boolean))
  const readyDraftsCount = drafts.filter((d) => d.vehicleId && d.parcelIds.length > 0 && d.totalEstWeightKg <= (DELIVERY_FLEET.find((v) => v.id === d.vehicleId)?.capacityKg ?? Infinity)).length
  const activeTotalParcels = drsList.reduce((sum, p) => sum + p.parcelIds.length, 0)
  const activeParcels = drsList.flatMap((d) => d.parcelIds.map(findParcel).filter(Boolean))
  const activeDelivered = activeParcels.filter((p) => p.status === DELIVERY_STATUS.DELIVERED).length
  const activeExceptions = activeParcels.filter((p) => p.status === DELIVERY_STATUS.EXCEPTION).length

  // Column filter option lists are derived from the full (unfiltered) set for
  // each tab, so picking one value doesn't make the others disappear from
  // the list of choices.
  const unassignedCityOptions = [...new Set(poolParcels.map((p) => p.consignee.city))].sort()
  const unassignedHubOptions = [...new Set(poolParcels.map((p) => p.hubName))].sort()

  const pendingHubOptions = [...new Set(drafts.map((d) => d.hubName))].sort()
  const pendingVehicleOptions = [...new Set(drafts.map((d) => DELIVERY_FLEET.find((v) => v.id === d.vehicleId)?.driverName).filter(Boolean))].sort()

  const activeHubOptions = [...new Set(drsList.map((p) => p.hubName))].sort()
  const activeClientOptions = [...new Set(drsList.flatMap((p) => p.parcelIds.map((id) => findParcel(id)?.clientName)).filter(Boolean))].sort()
  const activeVehicleOptions = [...new Set(drsList.map((p) => p.driverName).filter(Boolean))].sort()

  function parcelMatchesDateMode(p) {
    if (unassignedDateMode === 'all') return true
    if (!p.scheduledDate) return false
    if (unassignedDateMode === 'breached') return p.scheduledDate < todayStr
    if (unassignedDateMode === 'range') {
      return (!unassignedRangeStart || p.scheduledDate >= unassignedRangeStart) &&
        (!unassignedRangeEnd || p.scheduledDate <= unassignedRangeEnd)
    }
    return true
  }
  const filteredPool = poolParcels.filter((p) =>
    parcelMatches(p, search) &&
    parcelMatchesDateMode(p) &&
    (filters.unassigned.city.size === 0 || filters.unassigned.city.has(p.consignee.city)) &&
    (filters.unassigned.hub.size === 0 || filters.unassigned.hub.has(p.hubName)),
  ).sort((a, b) => {
    if (!a.scheduledDate) return 1
    if (!b.scheduledDate) return -1
    return a.scheduledDate === b.scheduledDate
      ? (a.scheduledTime || '').localeCompare(b.scheduledTime || '')
      : a.scheduledDate.localeCompare(b.scheduledDate)
  })
  const breachedCount = poolParcels.filter((p) => p.scheduledDate && p.scheduledDate < todayStr).length
  const dueTodayCount = poolParcels.filter((p) => p.scheduledDate === todayStr).length

  const dueTodayPendingCount = drafts.flatMap((d) => d.parcelIds).filter((id) => findParcel(id)?.scheduledDate === todayStr).length
  function draftMatchesDateFilter(d) {
    if (pendingDateFilter !== 'range') return true
    const dates = d.parcelIds.map((id) => findParcel(id)?.scheduledDate).filter(Boolean)
    return dates.some((date) => (!pendingRangeStart || date >= pendingRangeStart) && (!pendingRangeEnd || date <= pendingRangeEnd))
  }
  const filteredDrafts = drafts.filter((d) => {
    const v = DELIVERY_FLEET.find((row) => row.id === d.vehicleId)
    return draftMatches(d, search) &&
      draftMatchesDateFilter(d) &&
      (filters.pending.hub.size === 0 || filters.pending.hub.has(d.hubName)) &&
      (filters.pending.vehicle.size === 0 || (v && filters.pending.vehicle.has(v.driverName)))
  })
  const filteredDrsList = drsList.filter((drs) => {
    const drsClients = new Set(drs.parcelIds.map((id) => findParcel(id)?.clientName).filter(Boolean))
    return drsMatches(drs, search) &&
      (filters.active.hub.size === 0 || filters.active.hub.has(drs.hubName)) &&
      (filters.active.vehicle.size === 0 || (drs.driverName && filters.active.vehicle.has(drs.driverName))) &&
      (filters.active.client.size === 0 || [...drsClients].some((c) => filters.active.client.has(c)))
  })
  const isSearching = search.trim().length > 0
  const unassignedFiltering = isSearching || unassignedDateMode !== 'all' || filters.unassigned.city.size > 0 || filters.unassigned.hub.size > 0
  const pendingFiltering = isSearching || pendingDateFilter !== 'all' || filters.pending.hub.size > 0 || filters.pending.vehicle.size > 0
  const activeFiltering = isSearching || filters.active.hub.size > 0 || filters.active.vehicle.size > 0 || filters.active.client.size > 0

  function recomputeWeight(draft, parcelIds) {
    return { ...draft, parcelIds, totalEstWeightKg: weightOf(parcelIds) }
  }
  function updateDraft(tempId, updater) {
    setDrafts((prev) => prev.map((d) => (d.tempId === tempId ? updater(d) : d)))
  }
  function handleRemoveParcel(tempId, parcelId) {
    updateDraft(tempId, (d) => recomputeWeight(d, d.parcelIds.filter((id) => id !== parcelId)))
  }
  function handleAddParcel(tempId, parcelId) {
    updateDraft(tempId, (d) => recomputeWeight(d, [...d.parcelIds, parcelId]))
  }
  function handleDelete(tempId) {
    setDrafts((prev) => prev.filter((d) => d.tempId !== tempId))
  }
  function handleBulkUnassign(tempId, parcelIds) {
    updateDraft(tempId, (d) => recomputeWeight(d, d.parcelIds.filter((id) => !parcelIds.includes(id))))
  }
  function handleBulkMove(sourceTempId, targetTempId, parcelIds) {
    setDrafts((prev) => prev.map((d) => {
      if (d.tempId === sourceTempId) return recomputeWeight(d, d.parcelIds.filter((id) => !parcelIds.includes(id)))
      if (d.tempId === targetTempId) return recomputeWeight(d, [...d.parcelIds, ...parcelIds])
      return d
    }))
  }
  function handleConfirmGenerate(draft) {
    const drs = generateDrs({ hubName: draft.hubName, vehicleId: draft.vehicleId, parcelIds: draft.parcelIds })
    setDrafts((prev) => prev.filter((d) => d.tempId !== draft.tempId))
    setDrsList([...DRS_SEED])
    setConfirmingDraft(null)
    setTab('active')
    setExpandedDrsId(drs.id)
  }
  function handleAssignFromUnassigned(targetTempId, parcelIds) {
    updateDraft(targetTempId, (d) => recomputeWeight(d, [...d.parcelIds, ...parcelIds]))
    setSelectedUnassigned(new Set())
    setTab('pending')
    setExpandedDraftId(targetTempId)
  }
  function handleCreateDrs(vehicleId, parcelIds) {
    const pickedHubs = [...new Set(parcelIds.map((id) => findParcel(id)?.hubId).filter(Boolean))]
    const singleHub = pickedHubs.length === 1 ? MINI_HUBS.find((h) => h.id === pickedHubs[0]) : null
    const tempId = `draft-manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const newDraft = {
      tempId,
      hubId: singleHub?.id ?? null,
      hubName: singleHub?.name ?? 'Multiple hubs',
      hubCity: singleHub?.city ?? '',
      vehicleId,
      parcelIds,
      totalEstWeightKg: weightOf(parcelIds),
    }
    setDrafts((prev) => [...prev, newDraft])
    setShowCreateModal(false)
    setTab('pending')
    setExpandedDraftId(tempId)
  }
  function toggleUnassignedSelected(id) {
    setSelectedUnassigned((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  function toggleUnassignedSelectAll() {
    setSelectedUnassigned((prev) => (prev.size === filteredPool.length ? new Set() : new Set(filteredPool.map((p) => p.id))))
  }
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <BackButton />
          <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">DRS (Delivery Run Sheet)</h1>
          <p className="mt-0.5 text-xs text-slate-500">Batch parcels waiting at a Mini Hub into a run sheet, assign a vehicle and captain, and hand it off for last-mile delivery.</p>
        </div>
        <button type="button" onClick={() => setShowCreateModal(true)} className={btnPrimary}>
          <Icon name="plus" className="h-4 w-4" />
          Create New DRS
        </button>
      </div>

      {showCreateModal && (
        <CreateDrsModal
          poolParcels={poolParcels}
          availableVehicles={DELIVERY_FLEET.filter((v) => v.status === DELIVERY_VEHICLE_STATUS.AVAILABLE)}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateDrs}
        />
      )}

      {confirmingDraft && (
        <GenerateConfirmModal
          draft={confirmingDraft}
          vehicle={DELIVERY_FLEET.find((v) => v.id === confirmingDraft.vehicleId)}
          onCancel={() => setConfirmingDraft(null)}
          onConfirm={handleConfirmGenerate}
        />
      )}

      {tab === 'pending' && (
        <p className="flex items-center gap-1.5 text-xs text-slate-400">
          <Icon name="info" className="h-3.5 w-3.5 shrink-0" />
          Parcels that reached a Mini Hub are auto-grouped once it has {MIN_PARCELS_TO_SUGGEST}+ waiting, packed onto the nearest available vehicle up to its capacity (max {MAX_STOPS_PER_DRS} stops per run) and ordered by pincode. Breached and priority parcels are packed first. A parcel stays in Unassigned Parcels when it can't be auto-placed — not enough volume yet, no vehicle available, or its draft was deleted.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2 rounded-xl bg-slate-100 p-1 text-sm">
          <button type="button" onClick={() => setTab('unassigned')} className={`rounded-lg px-4 py-2 font-medium transition-colors ${tab === 'unassigned' ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500 hover:text-slate-700'}`}>
            Unassigned Parcels <span className="text-slate-400">({poolParcels.length})</span>
          </button>
          <button type="button" onClick={() => setTab('pending')} className={`rounded-lg px-4 py-2 font-medium transition-colors ${tab === 'pending' ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500 hover:text-slate-700'}`}>
            Pending DRS <span className="text-slate-400">({drafts.length})</span>
          </button>
          <button type="button" onClick={() => setTab('active')} className={`rounded-lg px-4 py-2 font-medium transition-colors ${tab === 'active' ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500 hover:text-slate-700'}`}>
            Active DRS <span className="text-slate-400">({drsList.length})</span>
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search DRS no., docket, consignee, client, vehicle no…"
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-8 text-sm text-slate-700 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40"
          />
          {isSearching && (
            <button type="button" onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <Icon name="close" className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {tab === 'unassigned' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Kpi label="Unassigned parcels" value={poolParcels.length} dot="bg-amber-500" />
            <Kpi label="Weight waiting" value={`${poolParcels.reduce((sum, p) => sum + p.weightKg, 0).toLocaleString('en-IN')} kg`} dot="bg-slate-400" />
            <Kpi label="Mini Hubs involved" value={new Set(poolParcels.map((p) => p.hubId)).size} dot="bg-sky-500" />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setUnassignedDateMode((m) => (m === 'breached' ? 'all' : 'breached'))
                setUnassignedRangeStart('')
                setUnassignedRangeEnd('')
              }}
              className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${unassignedDateMode === 'breached' ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${breachedCount > 0 ? 'bg-rose-500' : 'bg-slate-300'}`} />
              Breached {breachedCount > 0 && `(${breachedCount})`}
            </button>
            <button
              type="button"
              onClick={() => {
                setUnassignedDateMode('range')
                setUnassignedRangeStart(todayStr)
                setUnassignedRangeEnd(todayStr)
              }}
              className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${unassignedDateMode === 'range' && unassignedRangeStart === todayStr && unassignedRangeEnd === todayStr ? 'border-brand-orange/40 bg-brand-orange/10 text-brand-orange-dark' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
            >
              Today {dueTodayCount > 0 && `(${dueTodayCount})`}
            </button>
            <DateRangeControl
              start={unassignedRangeStart}
              end={unassignedRangeEnd}
              minDate={addDays(todayStr, 1)}
              onChange={(start, end) => { setUnassignedDateMode('range'); setUnassignedRangeStart(start); setUnassignedRangeEnd(end) }}
            />
            {unassignedDateMode !== 'all' && (
              <button
                type="button"
                onClick={() => { setUnassignedDateMode('all'); setUnassignedRangeStart(''); setUnassignedRangeEnd('') }}
                className="text-xs font-medium text-slate-400 hover:text-slate-600"
              >
                Clear
              </button>
            )}
          </div>

          {poolParcels.length === 0 ? (
            <EmptyState icon="approve" title="Nothing unassigned" subtitle="Every parcel at a Mini Hub is already in a suggested or generated run sheet." />
          ) : filteredPool.length === 0 ? (
            <EmptyState icon="search" title="No matches" subtitle="Nothing in Unassigned Parcels matches your search and filters." />
          ) : (
            <div className={`overflow-hidden ${card}`}>
              <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 px-6 py-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                  Waiting to be assigned to a DRS {unassignedFiltering && `(${filteredPool.length} of ${poolParcels.length})`}
                </span>
                {selectedUnassigned.size > 0 && (
                  <div className="flex flex-wrap items-center gap-2 rounded-lg bg-brand-orange/10 px-2.5 py-1">
                    <span className="text-xs font-semibold text-brand-orange-dark">{selectedUnassigned.size} selected</span>
                    <AssignDropdown
                      drafts={drafts}
                      movingWeightKg={weightOf([...selectedUnassigned])}
                      onAssign={(targetTempId) => handleAssignFromUnassigned(targetTempId, [...selectedUnassigned])}
                    />
                  </div>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className={thCls}>
                        <input
                          type="checkbox"
                          checked={selectedUnassigned.size === filteredPool.length && filteredPool.length > 0}
                          onChange={toggleUnassignedSelectAll}
                          className="h-3.5 w-3.5 rounded border-slate-300 accent-brand-orange"
                        />
                      </th>
                      <th className={thCls}>Docket / AWB</th>
                      <th className={thCls}>Promised delivery</th>
                      <th className={thCls}>
                        Mini Hub
                        <ColumnFilter label="hub" options={unassignedHubOptions} selected={filters.unassigned.hub} onChange={(s) => setColumnFilter('unassigned', 'hub', s)} />
                      </th>
                      <th className={thCls}>
                        Delivery Pincode-City
                        <ColumnFilter label="city" options={unassignedCityOptions} selected={filters.unassigned.city} onChange={(s) => setColumnFilter('unassigned', 'city', s)} />
                      </th>
                      <th className={thCls}>Weight</th>
                      <th className={thCls} />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredPool.map((p) => (
                      <tr key={p.id} className={rowCls}>
                        <td className={tdCls}>
                          <input
                            type="checkbox"
                            checked={selectedUnassigned.has(p.id)}
                            onChange={() => toggleUnassignedSelected(p.id)}
                            className="h-3.5 w-3.5 rounded border-slate-300 accent-brand-orange"
                          />
                        </td>
                        <td className={`${tdCls} font-medium text-slate-800`}>{p.id}</td>
                        <td className={tdCls}>
                          {p.scheduledDate ? (
                            <span className={p.scheduledDate < todayStr ? 'font-medium text-rose-600' : p.scheduledDate === todayStr ? 'font-medium text-brand-orange-dark' : 'text-slate-500'}>
                              {p.scheduledDate}{p.scheduledTime ? ` · ${p.scheduledTime}` : ''}
                            </span>
                          ) : '—'}
                        </td>
                        <td className={tdCls}>{p.hubName}</td>
                        <td className={tdCls}>{p.consignee.pincode} - {p.consignee.city}</td>
                        <td className={tdCls}>{p.weightKg} kg</td>
                        <td className={`${tdCls} text-right`}>
                          <AssignDropdown
                            drafts={drafts}
                            movingWeightKg={p.weightKg}
                            onAssign={(targetTempId) => handleAssignFromUnassigned(targetTempId, [p.id])}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : tab === 'pending' ? (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Kpi label="Suggested run sheets" value={drafts.length} dot="bg-slate-400" />
            <Kpi label="Ready to generate" value={readyDraftsCount} dot="bg-emerald-500" />
            <Kpi label="Unassigned parcels" value={poolParcels.length} dot="bg-amber-500" />
            <Kpi label="Vehicles suggested" value={usedVehicleIds.size} dot="bg-sky-500" />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Planned</span>
            <button
              type="button"
              onClick={() => {
                setPendingDateFilter('range')
                setPendingRangeStart(todayStr)
                setPendingRangeEnd(todayStr)
              }}
              className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${pendingDateFilter === 'range' && pendingRangeStart === todayStr && pendingRangeEnd === todayStr ? 'border-brand-orange/40 bg-brand-orange/10 text-brand-orange-dark' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
            >
              Today {dueTodayPendingCount > 0 && `(${dueTodayPendingCount})`}
            </button>
            <DateRangeControl
              start={pendingRangeStart}
              end={pendingRangeEnd}
              minDate={addDays(todayStr, 1)}
              onChange={(start, end) => { setPendingDateFilter('range'); setPendingRangeStart(start); setPendingRangeEnd(end) }}
            />
            {pendingDateFilter !== 'all' && (
              <button
                type="button"
                onClick={() => { setPendingDateFilter('all'); setPendingRangeStart(''); setPendingRangeEnd('') }}
                className="text-xs font-medium text-slate-400 hover:text-slate-600"
              >
                Clear
              </button>
            )}
          </div>

          {drafts.length === 0 ? (
            <EmptyState
              icon="approve"
              title={poolParcels.length === 0 ? 'Nothing waiting to be grouped' : 'No suggestions left'}
              subtitle={poolParcels.length === 0 ? 'Every parcel is already in a run sheet.' : 'Add parcels back from the Unassigned Parcels tab.'}
            />
          ) : filteredDrafts.length === 0 ? (
            <EmptyState icon="search" title="No matches" subtitle="Nothing in Pending DRS matches your search and filters." />
          ) : (
            <div className={`overflow-hidden ${card}`}>
              <div className="border-b border-slate-100 px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Suggested run sheets {pendingFiltering && `(${filteredDrafts.length} of ${drafts.length})`}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className={thCls}>
                        Reporting Mini Hub
                        <ColumnFilter label="hub" options={pendingHubOptions} selected={filters.pending.hub} onChange={(s) => setColumnFilter('pending', 'hub', s)} />
                      </th>
                      <th className={thCls}>
                        Suggested Vehicle
                        <ColumnFilter label="driver" options={pendingVehicleOptions} selected={filters.pending.vehicle} onChange={(s) => setColumnFilter('pending', 'vehicle', s)} />
                      </th>
                      <th className={thCls}>Utilization</th>
                      <th className={thCls}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDrafts.map((draft) => (
                      <DraftRow
                        key={draft.tempId}
                        draft={draft}
                        isOpen={expandedDraftId === draft.tempId}
                        siblingDrafts={drafts.filter((d) => d.tempId !== draft.tempId)}
                        onToggle={() => setExpandedDraftId(expandedDraftId === draft.tempId ? null : draft.tempId)}
                        onRemoveParcel={handleRemoveParcel}
                        onAddParcel={handleAddParcel}
                        onDelete={() => handleDelete(draft.tempId)}
                        onGenerate={setConfirmingDraft}
                        onBulkUnassign={handleBulkUnassign}
                        onBulkMove={handleBulkMove}
                        poolParcels={poolParcels}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Kpi label="Run sheets" value={drsList.length} dot="bg-sky-500" />
            <Kpi label="Parcels on run sheets" value={activeTotalParcels} dot="bg-slate-400" />
            <Kpi label="Delivered" value={activeDelivered} dot="bg-emerald-500" />
            <Kpi label="Exceptions" value={activeExceptions} dot="bg-rose-500" />
          </div>

          {drsList.length === 0 ? (
            <EmptyState icon="route" title="No run sheets generated yet" subtitle="Generate one from the Pending DRS tab to see it here." />
          ) : filteredDrsList.length === 0 ? (
            <EmptyState icon="search" title="No matches" subtitle="Nothing in Active DRS matches your search and filters." />
          ) : (
            <div className={`overflow-hidden ${card}`}>
              <div className="border-b border-slate-100 px-6 py-3 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Run sheets {activeFiltering && `(${filteredDrsList.length} of ${drsList.length})`}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr>
                      <th className={thCls}>DRS No.</th>
                      <th className={thCls}>
                        Hub / Parcels
                        <ColumnFilter label="hub" options={activeHubOptions} selected={filters.active.hub} onChange={(s) => setColumnFilter('active', 'hub', s)} />
                      </th>
                      <th className={thCls}>
                        Client
                        <ColumnFilter label="client" options={activeClientOptions} selected={filters.active.client} onChange={(s) => setColumnFilter('active', 'client', s)} />
                      </th>
                      <th className={thCls}>
                        Captain / Vehicle
                        <ColumnFilter label="captain" options={activeVehicleOptions} selected={filters.active.vehicle} onChange={(s) => setColumnFilter('active', 'vehicle', s)} />
                      </th>
                      <th className={thCls}>Weight</th>
                      <th className={thCls}>Status</th>
                      <th className={thCls} />
                    </tr>
                  </thead>
                  <tbody>
                    {filteredDrsList.map((drs) => (
                      <ActiveDrsRow
                        key={drs.id}
                        drs={drs}
                        isOpen={expandedDrsId === drs.id}
                        onToggle={() => setExpandedDrsId(expandedDrsId === drs.id ? null : drs.id)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
