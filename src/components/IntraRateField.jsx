import { useState } from 'react'

// Intra-city rate: one ₹/kg price charged when pickup and delivery pincodes are
// in the same city. Sits beside the region grid, not inside it. The checkbox
// turns the rule on/off: value === null means off, and same-city parcels then
// fall back to the grid's same-region price (e.g. North 1 → North 1).
// `restore` is the value to put back when the box is ticked again.
//
// Optionally (when `regionNames` is given) a different intra-city rate can be set
// per region: a blank region uses the main rate above. byRegion = { [region]: '5' }.
export default function IntraRateField({ value, onChange, restore = '', placeholder = '0', hint, className = '', regionNames, byRegion = {}, onByRegionChange }) {
  const on = value !== null && value !== undefined
  const canRegion = on && regionNames?.length > 0 && onByRegionChange
  const set = Object.values(byRegion).filter((v) => v !== '' && v != null).length
  const [open, setOpen] = useState(set > 0)
  const defaultLabel = value === '' || value == null ? '0' : value

  function setRegion(name, raw) {
    if (!/^\d*\.?\d{0,2}$/.test(raw)) return
    const next = { ...byRegion }
    if (raw === '') delete next[name]
    else next[name] = raw
    onByRegionChange(next)
  }

  return (
    <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${className}`}>
      <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600">
        <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked ? restore : null)} className="h-4 w-4 rounded border-slate-300 accent-brand-orange" />
        Intra-city rate
      </label>
      {on ? (
        <>
          <span className="relative">
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">₹</span>
            <input
              type="number"
              min="0"
              step="0.25"
              value={value}
              onChange={(e) => onChange(e.target.value === '' ? '' : String(Math.max(0, Number(e.target.value) || 0)))}
              placeholder={placeholder}
              className="w-28 rounded-xl border border-slate-200 bg-white py-2 pl-7 pr-10 text-sm tabular-nums focus:outline focus:outline-2 focus:outline-brand-orange/40"
            />
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">/kg</span>
          </span>
          <span className="text-xs text-slate-400">{hint ?? 'when pickup and delivery are in the same city'}</span>
          {canRegion && (
            <button type="button" onClick={() => setOpen((o) => !o)} className={`ml-auto rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors ${open ? 'border-brand-orange/40 bg-orange-50 text-brand-orange-dark hover:bg-orange-100' : 'border-brand-orange bg-brand-orange text-white shadow-soft hover:bg-brand-orange-dark'}`}>
              {open ? 'Hide region rates' : 'Configure intra rates by region'}
              {!open && set > 0 ? <span className="ml-1.5 rounded-full bg-white/25 px-1.5 py-0.5 text-[10px] font-bold">{set} set</span> : null}
            </button>
          )}
          {canRegion && open && (
            <div className="w-full border-t border-slate-200 pt-2.5">
              <p className="mb-2 text-[11px] text-slate-400">₹/kg per region · blank = ₹{defaultLabel} (rate above)</p>
              <div className="grid grid-cols-4 gap-x-2 gap-y-2.5 sm:grid-cols-5 lg:grid-cols-7">
                {regionNames.map((name) => {
                  const v = byRegion[name] ?? ''
                  return (
                    <label key={name} className="block">
                      <span className={`mb-0.5 block truncate text-[10px] font-semibold uppercase tracking-wide ${v !== '' ? 'text-brand-orange-dark' : 'text-slate-400'}`}>{name}</span>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={v}
                        onChange={(e) => setRegion(name, e.target.value)}
                        placeholder={String(defaultLabel)}
                        className={`w-full rounded-lg border bg-white px-2 py-1.5 text-center text-sm tabular-nums focus:outline focus:outline-2 focus:outline-brand-orange/40 ${v !== '' ? 'border-brand-orange bg-brand-orange/5 font-semibold text-slate-900' : 'border-slate-200 text-slate-700 placeholder:text-slate-300'}`}
                      />
                    </label>
                  )
                })}
              </div>
            </div>
          )}
        </>
      ) : (
        <span className="text-xs text-slate-400">Off — same-city parcels use the grid's same-region price (e.g. North 1 → North 1)</span>
      )}
    </div>
  )
}
