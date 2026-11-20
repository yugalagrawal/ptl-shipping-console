// Intra-city rate: one ₹/kg price charged when pickup and delivery pincodes are
// in the same city. Sits beside the region grid, not inside it. The checkbox
// turns the rule on/off: value === null means off, and same-city parcels then
// fall back to the grid's same-region price (e.g. North 1 → North 1).
// `restore` is the value to put back when the box is ticked again.
export default function IntraRateField({ value, onChange, restore = '', placeholder = '0', hint, className = '' }) {
  const on = value !== null && value !== undefined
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
        </>
      ) : (
        <span className="text-xs text-slate-400">Off — same-city parcels use the grid's same-region price (e.g. North 1 → North 1)</span>
      )}
    </div>
  )
}
