import { useState } from 'react'
import Icon from './Icon.jsx'
import { card, btnPrimary, btnSecondary } from './ui.js'
import { LT_USERS } from '../data/users.js'

// Visual building blocks shared by the Client and Partner portal home pages.
export const LABEL = 'mb-1.5 flex items-center gap-1 text-xs font-medium text-slate-600'
export const INPUT =
  'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 transition-colors focus:border-brand-orange focus:outline focus:outline-2 focus:outline-brand-orange/20'

const GST = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/
const PAN = /^[A-Z]{5}\d{4}[A-Z]$/


// ───────────────────────── Road map ─────────────────────────
// A route drawn as a road: stops along a track, a truck parked at the current
// one. Used big in the hero (setup journey) and small on every live pickup.
export function RoadMap({ nodes, at, dark, compact }) {
  const last = nodes.length - 1
  const pct = last ? (at / last) * 100 : 0
  const trackBg = dark ? 'bg-white/15' : 'bg-slate-200'
  return (
    <div className={`relative ${compact ? 'h-12' : 'h-24'}`}>
      <div className={`absolute ${compact ? 'left-7 right-7 top-[14px]' : 'left-14 right-14 top-[30px]'}`}>
        <div className={`h-1 rounded-full ${trackBg}`} />
        <div className="absolute left-0 top-0 h-1 rounded-full bg-gradient-to-r from-emerald-400 to-brand-orange transition-all" style={{ width: `${pct}%` }} />
      </div>
      <div className="relative flex justify-between">
        {nodes.map((n, i) => {
          const done = i < at
          const now = i === at
          return (
            <div key={n.label} className={`flex flex-col items-center ${compact ? 'w-14' : 'w-28'}`}>
              {now && !compact && (
                <span className="mb-1 flex h-6 items-center gap-1 rounded-full bg-brand-orange px-2 text-[10px] font-semibold text-white shadow-soft">
                  <Icon name="truck" className="h-3 w-3" /> You are here
                </span>
              )}
              {!(now && !compact) && !compact && <span className="mb-1 h-6" />}
              <span
                className={`relative z-10 flex items-center justify-center rounded-full ${compact ? 'h-7 w-7' : 'h-10 w-10'} ${
                  done ? 'bg-emerald-500 text-white' : now ? 'bg-brand-orange text-white ring-4 ring-brand-orange/25' : dark ? 'bg-white/10 text-slate-400 ring-1 ring-white/15' : 'bg-white text-slate-400 ring-1 ring-slate-200'
                }`}
              >
                {done ? <Icon name="approve" className={compact ? 'h-3.5 w-3.5' : 'h-5 w-5'} /> : now && compact ? <Icon name="truck" className="h-3.5 w-3.5" /> : <Icon name={n.icon} className={compact ? 'h-3.5 w-3.5' : 'h-[18px] w-[18px]'} />}
              </span>
              <span className={`mt-1.5 text-center font-medium ${compact ? 'text-[10px]' : 'text-xs'} ${done ? (dark ? 'text-emerald-300' : 'text-emerald-600') : now ? (dark ? 'text-white' : 'text-slate-900') : dark ? 'text-slate-400' : 'text-slate-400'}`}>
                {n.label}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ───────────────────────── Hero ─────────────────────────
export function Hero({ eyebrow, title, sub, children, footer }) {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-navy via-[#16264a] to-[#22346a] px-8 py-8 text-white shadow-soft">
      <div className="pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full bg-brand-orange/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 left-1/3 h-64 w-64 rounded-full bg-sky-400/10 blur-3xl" />
      <svg className="pointer-events-none absolute right-0 top-0 h-full w-1/2 opacity-[0.07]" viewBox="0 0 400 200" fill="none" stroke="white" strokeWidth="1" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => <path key={i} d={`M0 ${20 + i * 22} Q200 ${i * 14} 400 ${30 + i * 20}`} />)}
      </svg>
      <div className="relative">
        {eyebrow && <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-orange-200">{eyebrow}</span>}
        <h1 className="mt-3 max-w-2xl text-[28px] font-semibold leading-tight tracking-tight">{title}</h1>
        {sub && <p className="mt-1.5 max-w-xl text-sm text-slate-300">{sub}</p>}
        {children}
        {footer && <div className="mt-6">{footer}</div>}
      </div>
    </section>
  )
}

// ───────────────────────── Verify ─────────────────────────
export function VerifyCard({ onVerified }) {
  const [method, setMethod] = useState('gst')
  const [value, setValue] = useState('')
  const ok = method === 'gst' ? GST.test(value) : PAN.test(value)
  const tile = (k, icon, title, note) => (
    <button
      type="button"
      onClick={() => { setMethod(k); setValue('') }}
      className={`flex flex-1 items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition-colors ${method === k ? 'border-brand-orange bg-orange-50/60' : 'border-slate-200 bg-white hover:border-slate-300'}`}
    >
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${method === k ? 'bg-brand-orange text-white' : 'bg-slate-100 text-slate-500'}`}><Icon name={icon} className="h-5 w-5" /></span>
      <span>
        <span className="block text-sm font-semibold text-slate-900">{title}</span>
        <span className="block text-xs text-slate-500">{note}</span>
      </span>
    </button>
  )
  return (
    <div className={`p-6 ${card}`}>
      <div className="flex items-center gap-2">
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-orange text-xs font-bold text-white">1</span>
        <h2 className="text-base font-semibold text-slate-900">Tell us who you are</h2>
      </div>
      <p className="mt-1 text-sm text-slate-500">One number is enough to confirm your business and open up the rest of the portal.</p>
      <div className="mt-5 flex flex-col gap-3 sm:flex-row">
        {tile('gst', 'invoice', 'I have a GSTIN', 'Fastest — also fills your billing address')}
        {tile('pan', 'file', 'I only have a PAN', 'Works for businesses without GST')}
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <label className="block">
          <span className={LABEL}>{method === 'gst' ? 'GSTIN' : 'PAN'}<span className="text-brand-orange-dark">*</span></span>
          <input
            value={value}
            onChange={(e) => setValue(e.target.value.toUpperCase().slice(0, method === 'gst' ? 15 : 10))}
            placeholder={method === 'gst' ? 'e.g. 27AAACN5678B1Z2' : 'e.g. AAACN5678B'}
            className={INPUT}
          />
        </label>
        <button
          type="button"
          disabled={!ok}
          onClick={onVerified}
          className={`${btnPrimary} disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:hover:bg-slate-200`}
        >
          Confirm business
        </button>
      </div>
      {value && !ok && <p className="mt-2 text-xs text-rose-500">That doesn't look right — a {method === 'gst' ? 'GSTIN has 15 characters' : 'PAN has 10 characters'}.</p>}
    </div>
  )
}

export function Donut({ counts }) {
  const total = counts.reduce((a, c) => a + c.n, 0)
  const R = 42
  const C = 2 * Math.PI * R
  let acc = 0
  return (
    <div className="relative h-40 w-40 shrink-0">
      <svg viewBox="0 0 100 100" className="-rotate-90">
        <circle cx="50" cy="50" r={R} fill="none" strokeWidth="11" className="stroke-slate-100" />
        {counts.map((c) => {
          if (!c.n) return null
          const len = (c.n / total) * C
          const el = <circle key={c.label} cx="50" cy="50" r={R} fill="none" strokeWidth="11" strokeLinecap="butt" strokeDasharray={`${len - 1.5} ${C - len + 1.5}`} strokeDashoffset={-acc} className={c.stroke} />
          acc += len
          return el
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-semibold tabular-nums text-slate-900">{total}</span>
        <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">pickups</span>
      </div>
    </div>
  )
}

// Demo estimate only — not real pricing.
export function ContactCard() {
  const rep = LT_USERS[0]
  return (
    <div className={`p-5 ${card}`}>
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-brand-orange to-orange-300 text-sm font-semibold text-white">
          {rep.name.split(' ').map((w) => w[0]).join('')}
        </span>
        <div className="min-w-0">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Your LetsTransport contact</div>
          <div className="text-sm font-semibold text-slate-900">{rep.name}</div>
          <div className="truncate text-xs text-slate-400">{rep.email}</div>
        </div>
      </div>
      <a href={`mailto:${rep.email}`} className={`${btnSecondary} mt-4 w-full`}>
        <Icon name="mail" className="h-4 w-4" /> Send a message
      </a>
    </div>
  )
}

export function Glass({ label, value, tone }) {
  return (
    <div className="rounded-2xl bg-white/10 px-5 py-3.5 ring-1 ring-white/10 backdrop-blur-sm">
      <div className="text-[11px] font-medium uppercase tracking-wider text-slate-300">{label}</div>
      <div className={`mt-0.5 text-3xl font-semibold tabular-nums ${tone}`}>{value}</div>
    </div>
  )
}


export function PerkRow({ perks }) {
  return (
    <div className="grid gap-4 sm:grid-cols-3">
      {perks.map((p) => (
        <div key={p.title} className={`relative overflow-hidden p-5 ${card}`}>
          <span className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${p.tone} text-white shadow-soft`}><Icon name={p.icon} className="h-5 w-5" /></span>
          <div className="mt-3.5 text-sm font-semibold text-slate-900">{p.title}</div>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">{p.note}</p>
        </div>
      ))}
    </div>
  )
}

