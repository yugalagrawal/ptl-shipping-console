import { card } from '../../components/ui.js'

export const C = { rev: '#0f766e', cost: '#ea580c', l1: '#ea580c', l2: '#2563eb', l3: '#64748b', ok: '#059669', bad: '#e11d48', mute: '#cbd5e1' }
export const th = 'whitespace-nowrap bg-slate-50 px-3 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500'
export const td = 'px-3 py-2.5 text-[13px] text-slate-700'
export const inr2 = (v) => `₹${v.toFixed(2)}`
export const pc = (x, d = 1) => `${(x * 100).toFixed(d)}%`
export const num = (v) => Math.round(v).toLocaleString('en-IN')

export function Seg({ value, onChange, options, size = 'md' }) {
  return (
    <div className="inline-flex gap-1 rounded-xl bg-slate-100 p-1 text-sm">
      {options.map(([k, l]) => (
        <button key={k} type="button" onClick={() => onChange(k)}
          className={`rounded-lg font-medium transition-colors ${size === 'lg' ? 'px-5 py-2' : 'px-4 py-1.5'} ${value === k ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500 hover:text-slate-700'}`}>
          {l}
        </button>
      ))}
    </div>
  )
}

export function Panel({ title, sub, right, children, className = '' }) {
  return (
    <section className={`${card} ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-2 px-5 pt-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          {sub && <p className="mt-0.5 max-w-3xl text-xs text-slate-500">{sub}</p>}
        </div>
        {right}
      </div>
      <div className="px-5 pb-5 pt-3">{children}</div>
    </section>
  )
}

// goodWhenUp: revenue/profit up is good, cost up is bad.
export function Delta({ cur, prev, goodWhenUp = true, points = false }) {
  if (prev == null || !prev) return null
  const d = points ? (cur - prev) * 100 : (cur - prev) / Math.abs(prev) * 100
  if (Math.abs(d) < 0.05) return <span className="text-[11px] text-slate-400">no change</span>
  const good = (d > 0) === goodWhenUp
  return <span className={`text-[11px] font-medium ${good ? 'text-emerald-600' : 'text-rose-600'}`}>{d > 0 ? '▲' : '▼'} {Math.abs(d).toFixed(1)}{points ? ' pts' : '%'} <span className="font-normal text-slate-400">vs previous</span></span>
}

export function Kpi({ label, value, sub, delta, dot, onClick, active }) {
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick}
      className={`p-4 text-left ${card} ${onClick ? 'transition-colors hover:border-slate-300' : ''} ${active ? 'ring-2 ring-brand-orange/50' : ''}`}>
      <div className="flex items-center gap-2">
        {dot && <span className="h-1.5 w-1.5 rounded-full" style={{ background: dot }} />}
        <span className="text-xs font-medium text-slate-500">{label}</span>
      </div>
      <div className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">{value}</div>
      {sub && <div className="mt-0.5 text-[11px] text-slate-400">{sub}</div>}
      {delta && <div className="mt-1">{delta}</div>}
    </Tag>
  )
}

// One row of a hierarchy: indent shows the parent/child, the bar shows size against the top of the tree.
export function TreeRow({ depth = 0, label, note, value, share, max, color, sign, strong, right }) {
  const w = max ? Math.min(100, Math.abs(share ?? 0) / max * 100) : 0
  return (
    <div className={`flex items-center gap-3 border-t border-slate-100 py-2 first:border-t-0 ${strong ? 'bg-slate-50/70' : ''}`} style={{ paddingLeft: 8 + depth * 22, paddingRight: 8 }}>
      <div className="w-[38%] min-w-0">
        <div className={`truncate text-[13px] ${strong ? 'font-semibold text-slate-900' : depth ? 'text-slate-700' : 'font-medium text-slate-800'}`}>{sign ? <span className="mr-1 text-slate-400">{sign}</span> : null}{label}</div>
        {note && <div className="truncate text-[11px] text-slate-400">{note}</div>}
      </div>
      <div className="h-2 flex-1 rounded-full bg-slate-100">
        <div className="h-2 rounded-full" style={{ width: `${w}%`, background: color }} />
      </div>
      <div className="w-24 text-right text-[13px] font-medium tabular-nums text-slate-900">{value}</div>
      <div className="hidden w-28 text-right text-[11px] tabular-nums text-slate-400 sm:block">{right}</div>
    </div>
  )
}

export function BarList({ rows, color = C.rev, fmt }) {
  const max = Math.max(...rows.map((r) => r.v), 1)
  return (
    <div className="space-y-2">
      {rows.map((r) => (
        <div key={r.k} className="flex items-center gap-3 text-[13px]">
          <div className="w-32 shrink-0 truncate text-slate-700" title={r.k}>{r.k}</div>
          <div className="h-2 flex-1 rounded-full bg-slate-100"><div className="h-2 rounded-full" style={{ width: `${(r.v / max) * 100}%`, background: r.color ?? color }} /></div>
          <div className="w-24 text-right font-medium tabular-nums text-slate-900">{fmt(r.v)}</div>
          {r.note != null && <div className="w-20 text-right text-[11px] text-slate-400">{r.note}</div>}
        </div>
      ))}
    </div>
  )
}

// Vertical bars per month. series: [{ label, values: number[], color }] (stacked).
export function MonthBars({ months, series, fmt, line }) {
  const W = 560, H = 190, pl = 8, pb = 24, pt = 10
  const totals = months.map((_, i) => series.reduce((s, x) => s + x.values[i], 0))
  const max = Math.max(...totals) * 1.1 || 1
  const bw = (W - pl) / months.length
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Monthly trend">
        {months.map((m, i) => {
          let y = H - pb
          return (
            <g key={m}>
              {series.map((s) => {
                const h = (s.values[i] / max) * (H - pb - pt)
                y -= h
                return <rect key={s.label} x={pl + i * bw + bw * 0.2} y={y} width={bw * 0.6} height={h} fill={s.color} rx="2" />
              })}
              <text x={pl + i * bw + bw / 2} y={H - 8} textAnchor="middle" className="fill-slate-400" fontSize="10">{m}</text>
              <text x={pl + i * bw + bw / 2} y={y - 4} textAnchor="middle" className="fill-slate-600" fontSize="10" fontWeight="600">{fmt(totals[i])}</text>
            </g>
          )
        })}
        {line && (
          <polyline fill="none" stroke="#0f172a" strokeWidth="2" points={months.map((_, i) => `${pl + i * bw + bw / 2},${(H - pb) - (line.values[i] / line.max) * (H - pb - pt)}`).join(' ')} />
        )}
      </svg>
      <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
        {series.map((s) => <span key={s.label} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm" style={{ background: s.color }} />{s.label}</span>)}
        {line && <span className="flex items-center gap-1.5"><span className="h-0.5 w-3 bg-slate-900" />{line.label}</span>}
      </div>
    </div>
  )
}
