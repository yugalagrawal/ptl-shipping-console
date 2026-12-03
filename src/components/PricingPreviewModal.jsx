import { useEffect } from 'react'
import Icon from './Icon.jsx'
import { ModeTags } from './ModeSelect.jsx'
import { RATE_CARDS, computeRateCardGrid } from '../data/standardRateCards.js'
import { REGIONS } from '../data/geoMaster.js'
import { ZONES } from '../data/pricing.js'

// Read-only preview of one pricing: what it is, its intra-city rates and the
// region-to-region rate grid. Opened by clicking a rate card in Rate cards by mode.
const SOURCE_LABEL = { 'rate-card': 'Standard rate card', 'standard-regions': 'Standard regions', template: 'Saved template', scratch: 'From scratch' }

// Grid for a pricing: its own (requests carry one), a rate card's, or the client's standard matrix.
function gridFor(client, p) {
  if (p.grid?.length && p.regionNames?.length) return { zones: p.regionNames, grid: p.grid }
  const card = p.source === 'rate-card' ? RATE_CARDS.find((c) => c.code === p.cardCode) : null
  if (card) return { zones: card.zones ?? REGIONS.map((r) => r.name), grid: computeRateCardGrid(card, p.discount ?? 0, {}) }
  if (client.matrix) return { zones: ZONES, grid: ZONES.map((o) => ZONES.map((d) => client.matrix?.[o]?.[d])) }
  return null
}

const F = ({ l, v }) =>
  v ? (
    <div>
      <div className="text-[11px] text-slate-400">{l}</div>
      <div className="text-[13px] font-medium text-slate-800">{v}</div>
    </div>
  ) : null

export default function PricingPreviewModal({ client, pricing: p, onClose, status }) {
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  const g = gridFor(client, p)
  const card = p.cardCode ? RATE_CARDS.find((c) => c.code === p.cardCode) : null
  const byRegion = Object.entries(p.intraByRegion ?? {})
  const name = p.pricingName || p.name
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 p-4" onClick={onClose}>
      <div className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-soft" onClick={(e) => e.stopPropagation()}>
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-brand-orange-dark"><Icon name="tag" className="h-5 w-5" /></span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-slate-900">{name}</h3>
                {p.isDefault && <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-brand-orange-dark">Default</span>}
                {status}
              </div>
              <div className="text-xs text-slate-500">{client.name}</div>
            </div>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 lg:grid-cols-4">
            <div>
              <div className="text-[11px] text-slate-400">Modes</div>
              <ModeTags modes={p.modes} />
            </div>
            <F l="Source" v={SOURCE_LABEL[p.source] ?? (p.source === 'standard-regions' || !p.source ? 'Standard regions' : p.source)} />
            <F l="Rate card" v={card ? `${card.name} (${card.code})` : ''} />
            <F l="Discount" v={p.discount ? `${p.discount}%` : ''} />
            <F l="Intra-city" v={p.intraRate != null ? `₹${p.intraRate}/kg` : 'Uses the grid (same-region cell)'} />
            <F l="Regions" v={g ? String(g.zones.length) : p.regions?.length ? String(p.regions.length) : ''} />
          </div>
          {byRegion.length > 0 && (
            <div>
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Intra-city by region</div>
              <div className="flex flex-wrap gap-2">
                {byRegion.map(([k, v]) => (
                  <span key={k} className="rounded-lg bg-slate-50 px-2.5 py-1 text-xs text-slate-700 ring-1 ring-slate-200">{k} <span className="font-semibold tabular-nums">₹{v}</span></span>
                ))}
              </div>
            </div>
          )}

          <div>
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">Rate grid · ₹/kg</div>
            {g ? (
              <div className="max-h-[360px] overflow-auto rounded-xl ring-1 ring-slate-200">
                <table className="w-full border-collapse text-xs">
                  <thead>
                    <tr className="sticky top-0 bg-slate-50">
                      <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wide text-slate-400">From ↓ To →</th>
                      {g.zones.map((n) => <th key={n} className="whitespace-nowrap px-2 py-2 text-center text-[10px] font-semibold text-slate-500">{n}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {g.zones.map((o, i) => (
                      <tr key={o} className="border-t border-slate-100">
                        <th className="whitespace-nowrap bg-slate-50 px-3 py-1.5 text-left font-semibold text-slate-700">{o}</th>
                        {g.zones.map((d, j) => <td key={d} className="px-2 py-1.5 text-center tabular-nums text-slate-700">{g.grid[i]?.[j] ?? '—'}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">The rate grid isn't available for this rate card in the prototype.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
