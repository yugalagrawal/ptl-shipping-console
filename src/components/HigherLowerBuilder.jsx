import { SIMPLE_RULE_TYPES } from '../data/pricing.js'

// One builder for "Higher of / Lower of" charge rules: 2-3 parts, each part is a
// basis (flat per AWB, per kg, % of freight / COD / invoice value) plus its value.
const UNIT = {
  flat_per_awb: { pre: '₹', post: '/AWB' },
  per_kg: { pre: '₹', post: '/kg' },
  percent_of_freight: { post: '% of freight' },
  percent_of_cod: { post: '% of COD' },
  percent_of_invoice: { post: '% of invoice value' },
}
const MIN_PARTS = 2
const MAX_PARTS = 3
const clamp = (v) => (v === '' ? '' : String(Math.max(0, Number(v) || 0)))

export default function HigherLowerBuilder({ rule, onChange, compact = false }) {
  const higher = rule.type !== 'min_of'
  const setOptions = (options) => onChange({ ...rule, options })
  const sel = `${compact ? 'w-40' : 'w-44'} shrink-0 rounded-lg border border-slate-200 bg-white ${compact ? 'px-2 py-1 text-xs' : 'px-2.5 py-2 text-sm'} text-slate-800 focus:outline focus:outline-2 focus:outline-brand-orange/40`
  const num = `${compact ? 'w-16 px-2 py-1 text-xs' : 'w-20 px-2.5 py-2 text-sm'} rounded-lg border border-slate-200 bg-white tabular-nums text-slate-800 focus:outline focus:outline-2 focus:outline-brand-orange/40`

  return (
    <div className="space-y-2">
      <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
        {[
          ['max_of', 'Higher of'],
          ['min_of', 'Lower of'],
        ].map(([t, label]) => (
          <button key={t} type="button" onClick={() => onChange({ ...rule, type: t })} className={`rounded-md px-3 py-1 ${rule.type === t ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500 hover:text-slate-700'}`}>
            {label}
          </button>
        ))}
      </div>
      {rule.options.map((opt, i) => {
        const u = UNIT[opt.type] ?? {}
        return (
          <div key={i} className="flex items-center gap-2">
            <span className="w-8 shrink-0 text-xs text-slate-400">{i === 0 ? 'Part' : 'or'}</span>
            <select value={opt.type} onChange={(e) => setOptions(rule.options.map((o, k) => (k === i ? { type: e.target.value, value: o.value } : o)))} className={sel}>
              {Object.entries(SIMPLE_RULE_TYPES).map(([t, label]) => (
                <option key={t} value={t}>
                  {label}
                </option>
              ))}
            </select>
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs text-slate-500">
              {u.pre}
              <input type="number" min="0" step="any" value={opt.value} placeholder="0" onChange={(e) => setOptions(rule.options.map((o, k) => (k === i ? { ...o, value: clamp(e.target.value) } : o)))} className={num} />
              {u.post}
            </span>
            {rule.options.length > MIN_PARTS && (
              <button type="button" onClick={() => setOptions(rule.options.filter((_, k) => k !== i))} title="Remove part" className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                ×
              </button>
            )}
          </div>
        )
      })}
      <div className="flex items-center gap-3 pl-10 text-xs">
        {rule.options.length < MAX_PARTS && (
          <button type="button" onClick={() => setOptions([...rule.options, { type: 'flat_per_awb', value: '' }])} className="font-medium text-brand-orange-dark hover:underline">
            + Add part
          </button>
        )}
        <span className="text-slate-400">whichever is {higher ? 'higher' : 'lower'}</span>
      </div>
    </div>
  )
}
