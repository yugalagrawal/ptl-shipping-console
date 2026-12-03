import { useEffect, useMemo, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { CLIENT_COLUMNS, CLIENT_COLUMN_GROUPS, DEFAULT_CLIENT_COLUMN_IDS } from '../data/clientColumns.js'

// "Select columns" button + dropdown: search, tick any client details, they appear as table columns.
export default function ClientColumnPicker({ value, onChange, columns = CLIENT_COLUMNS, groups: groupNames = CLIENT_COLUMN_GROUPS, defaultIds = DEFAULT_CLIENT_COLUMN_IDS }) {
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const onDoc = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  const selected = useMemo(() => new Set(value), [value])
  const s = q.trim().toLowerCase()
  const groups = useMemo(() => groupNames.map((g) => ({
    name: g,
    cols: columns.filter((c) => c.group === g && (!s || c.label.toLowerCase().includes(s) || g.toLowerCase().includes(s))),
  })).filter((g) => g.cols.length), [s, columns, groupNames])

  const toggle = (c) => {
    if (c.fixed) return
    onChange(selected.has(c.id) ? value.filter((x) => x !== c.id) : [...value, c.id])
  }
  const setGroup = (cols, on) => {
    const ids = cols.filter((c) => !c.fixed).map((c) => c.id)
    onChange(on ? [...new Set([...value, ...ids])] : value.filter((x) => !ids.includes(x)))
  }
  const DEFAULT_LABELS = columns.filter((c) => defaultIds.includes(c.id)).map((c) => c.label).join(', ')
  const isDefault = value.length === defaultIds.length && defaultIds.every((x) => selected.has(x))

  return (
    <div ref={ref} className="relative ml-auto">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex items-center gap-1.5 rounded-xl border bg-white px-3.5 py-2 text-sm font-medium transition-colors hover:bg-slate-50 ${open ? 'border-brand-orange text-slate-900' : 'border-slate-200 text-slate-600'}`}
      >
        <Icon name="columns" className="h-4 w-4" />
        Select columns
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-slate-600">{value.length}</span>
      </button>

      {open && (
        <div className="absolute right-0 z-30 mt-2 w-[340px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
          <div className="border-b border-slate-100 p-3">
            <div className="relative">
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                autoFocus
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search columns…"
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40"
              />
            </div>
            <div className="mt-2 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500">{value.length} of {columns.length} columns shown</span>
              <button
                type="button"
                onClick={() => onChange(defaultIds)}
                title={`Default view: ${DEFAULT_LABELS}`}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-medium transition-colors ${isDefault ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
              >
                {isDefault && <span>✓</span>}
                Default view
              </button>
            </div>
          </div>

          <div className="max-h-[340px] overflow-y-auto p-2">
            {groups.map((g) => {
              const free = g.cols.filter((c) => !c.fixed)
              const allOn = free.length > 0 && free.every((c) => selected.has(c.id))
              return (
                <div key={g.name} className="mb-1">
                  <div className="flex items-center justify-between px-2 pb-1 pt-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{g.name}</span>
                    {free.length > 0 && (
                      <button type="button" onClick={() => setGroup(g.cols, !allOn)} className="text-[11px] font-medium text-slate-400 hover:text-slate-700">
                        {allOn ? 'Clear' : 'Select all'}
                      </button>
                    )}
                  </div>
                  {g.cols.map((c) => {
                    const on = selected.has(c.id)
                    return (
                      <button key={c.id} type="button" onClick={() => toggle(c)} disabled={c.fixed} className="flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm hover:bg-slate-50 disabled:cursor-default disabled:hover:bg-transparent">
                        <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] ${on ? 'border-brand-orange bg-brand-orange text-white' : 'border-slate-300'} ${c.fixed ? 'opacity-50' : ''}`}>{on ? '✓' : ''}</span>
                        <span className={on ? 'text-slate-900' : 'text-slate-600'}>{c.label}</span>
                        {c.fixed && <span className="ml-auto text-[11px] text-slate-400">Always shown</span>}
                      </button>
                    )
                  })}
                </div>
              )
            })}
            {groups.length === 0 && <div className="px-3 py-6 text-center text-sm text-slate-400">No columns match "{q}".</div>}
          </div>
        </div>
      )}
    </div>
  )
}
