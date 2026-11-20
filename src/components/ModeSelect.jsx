import { PRICING_MODES } from '../data/pricing.js'

// Multi-select of transport modes — four chips, tick any number.
export function ModeSelect({ value, onChange, className = '' }) {
  const toggle = (m) => onChange(value.includes(m) ? value.filter((x) => x !== m) : [...value, m])
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {PRICING_MODES.map((m) => {
        const on = value.includes(m)
        return (
          <button
            key={m}
            type="button"
            onClick={() => toggle(m)}
            aria-pressed={on}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors ${
              on ? 'border-brand-orange bg-orange-50 text-slate-900' : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 hover:text-slate-800'
            }`}
          >
            <span className={`flex h-3.5 w-3.5 items-center justify-center rounded border text-[9px] ${on ? 'border-brand-orange bg-brand-orange text-white' : 'border-slate-300'}`}>{on ? '✓' : ''}</span>
            {m}
          </button>
        )
      })}
    </div>
  )
}

// Read-only small tags for a list of modes.
export function ModeTags({ modes, className = '' }) {
  if (!modes?.length) return <span className={`text-xs text-slate-300 ${className}`}>No mode</span>
  return (
    <span className={`inline-flex flex-wrap gap-1 ${className}`}>
      {modes.map((m) => (
        <span key={m} className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">{m}</span>
      ))}
    </span>
  )
}
