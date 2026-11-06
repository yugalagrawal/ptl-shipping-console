import { useRef, useState } from 'react'

// Column-header filter / sort menus for tables (My Clients first). Each header
// shows its label plus a small button; the button turns orange when that column
// has an active filter or is the current sort.

const funnel = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
    <path d="M2.5 3.5h11L9.5 8.5v4l-3 1.5v-5.5z" />
  </svg>
)
const sortIcon = (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
    <path d="M5 13V3M2.5 5.5 5 3l2.5 2.5M11 3v10M8.5 10.5 11 13l2.5-2.5" />
  </svg>
)

// `kind`: 'filter' | 'sort' — which icon; `active` highlights it. `panel(close)` renders the popover body.
export function ColumnTh({ label, kind = 'filter', active, panel, className = '', align = 'left' }) {
  const [pos, setPos] = useState(null) // fixed position so the popover isn't clipped by the table's scroll wrapper
  const btn = useRef(null)
  const toggle = () => {
    if (pos) return setPos(null)
    const r = btn.current.getBoundingClientRect()
    const width = 240
    setPos({ top: r.bottom + 6, left: Math.max(8, Math.min(r.left - 12, window.innerWidth - width - 8)) })
  }
  return (
    <th className={`px-6 py-3 text-[11px] font-medium uppercase tracking-wider text-slate-400 ${align === 'right' ? 'text-right' : 'text-left'} ${className}`}>
      <span className={`inline-flex items-center gap-1.5 ${align === 'right' ? 'flex-row-reverse' : ''}`}>
        <span className="whitespace-nowrap">{label}</span>
        <button
          ref={btn}
          type="button"
          onClick={toggle}
          aria-label={`${kind === 'sort' ? 'Sort' : 'Filter'} by ${label}`}
          className={`rounded-md p-1 transition-colors ${active ? 'bg-brand-orange/10 text-brand-orange-dark' : 'text-slate-300 hover:bg-slate-100 hover:text-slate-500'}`}
        >
          {kind === 'sort' ? sortIcon : funnel}
        </button>
      </span>
      {pos && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setPos(null)} />
          <div style={{ top: pos.top, left: pos.left }} className="fixed z-40 w-60 rounded-2xl bg-white p-1.5 text-left normal-case tracking-normal shadow-lg ring-1 ring-slate-200">
            {panel(() => setPos(null))}
          </div>
        </>
      )}
    </th>
  )
}

export function SortPanel({ options, value, onChange, close }) {
  return (
    <div>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => { onChange(o.value); close() }}
          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-slate-50 ${value === o.value ? 'font-medium text-slate-900' : 'text-slate-600'}`}
        >
          {o.label}
          {value === o.value && <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" />}
        </button>
      ))}
    </div>
  )
}

// Checkbox list (multi-select), optionally with its own search box. Nothing ticked = no filter.
export function MultiSelectPanel({ options, values, onChange, searchable, placeholder = 'Search…' }) {
  const [q, setQ] = useState('')
  const shown = options.filter((o) => o.label.toLowerCase().includes(q.trim().toLowerCase()))
  const toggle = (v) => onChange(values.includes(v) ? values.filter((x) => x !== v) : [...values, v])
  return (
    <div>
      {searchable && (
        <div className="px-1.5 pb-1.5 pt-0.5">
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={placeholder}
            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-700 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40"
          />
        </div>
      )}
      <div className="max-h-56 overflow-y-auto">
        {shown.length === 0 && <p className="px-3 py-2 text-xs text-slate-400">No matches</p>}
        {shown.map((o) => (
          <label key={o.value} className="flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-slate-700 transition-colors hover:bg-slate-50">
            <input type="checkbox" checked={values.includes(o.value)} onChange={() => toggle(o.value)} className="h-3.5 w-3.5 rounded accent-brand-orange" />
            {o.label}
          </label>
        ))}
      </div>
      <div className="mt-1 flex items-center justify-between border-t border-slate-100 px-3 pb-1 pt-2 text-xs">
        <span className="text-slate-400">{values.length ? `${values.length} selected` : 'All'}</span>
        <button type="button" onClick={() => onChange([])} disabled={!values.length} className="font-medium text-brand-orange-dark disabled:opacity-30">Clear</button>
      </div>
    </div>
  )
}

// Min / max number range.
export function RangePanel({ min, max, onChange, prefix = '' }) {
  const field = 'w-full rounded-lg border border-slate-200 py-1.5 pl-6 pr-2 text-sm tabular-nums text-slate-700 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40'
  return (
    <div className="p-2">
      <div className="flex items-center gap-2">
        <label className="relative flex-1">
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">{prefix}</span>
          <input type="number" min="0" value={min} onChange={(e) => onChange({ min: e.target.value, max })} placeholder="Min" className={field} />
        </label>
        <span className="text-slate-300">–</span>
        <label className="relative flex-1">
          <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">{prefix}</span>
          <input type="number" min="0" value={max} onChange={(e) => onChange({ min, max: e.target.value })} placeholder="Max" className={field} />
        </label>
      </div>
      <div className="mt-2 flex justify-end text-xs">
        <button type="button" onClick={() => onChange({ min: '', max: '' })} disabled={min === '' && max === ''} className="font-medium text-brand-orange-dark disabled:opacity-30">Clear</button>
      </div>
    </div>
  )
}
