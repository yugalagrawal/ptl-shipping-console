import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { card, btnPrimary, btnSecondary } from '../../components/ui.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { PICKUPS_SEED, PICKUP_STATUS, PICKUP_STATUS_LABEL, PICKUP_STATUS_BADGE } from '../../data/pickups.js'
import { RoadMap, Hero, VerifyCard, PerkRow, Donut, ContactCard, Glass, INPUT } from '../../components/portalParts.jsx'

const SETUP_ROAD = [
  { label: 'Verify business', icon: 'shield' },
  { label: 'Book first pickup', icon: 'order' },
  { label: 'Reaches our hub', icon: 'warehouse' },
]
const PICKUP_ROAD = [
  { label: 'Booked', icon: 'order' },
  { label: 'Assigned', icon: 'user' },
  { label: 'Picked up', icon: 'truck' },
  { label: 'At hub', icon: 'warehouse' },
]
function roadIndex(status) {
  if (status === PICKUP_STATUS.CREATED || status === PICKUP_STATUS.DRAFT) return 0
  if (status === PICKUP_STATUS.ASSIGNED) return 1
  if (status === PICKUP_STATUS.AT_HUB || status === PICKUP_STATUS.DROPPED) return 3
  return 2
}

const PERKS = [
  { icon: 'truck', title: 'We come to you', note: 'Pickup from your own site, on a slot you choose.', tone: 'from-orange-400 to-brand-orange' },
  { icon: 'tracking', title: 'Watch it travel', note: 'See every pickup move until it reaches the hub.', tone: 'from-sky-400 to-sky-600' },
  { icon: 'invoice', title: 'Pay once', note: 'All your loads roll into one tidy invoice.', tone: 'from-emerald-400 to-emerald-600' },
]

// ───────────────────────── Live view ─────────────────────────
function QuoteCard() {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [kg, setKg] = useState('')
  const ready = /^\d{6}$/.test(from) && /^\d{6}$/.test(to) && Number(kg) > 0
  const gap = ready ? Math.abs(Number(from.slice(0, 2)) - Number(to.slice(0, 2))) : 0
  const quote = ready ? { cost: Math.max(250, Math.round((6 + gap * 0.45) * Number(kg))), days: 2 + Math.floor(gap / 12) } : null
  const num = (v, set, ph, len) => <input value={v} inputMode="numeric" onChange={(e) => set(e.target.value.replace(/\D/g, '').slice(0, len))} placeholder={ph} className={INPUT} />
  return (
    <div className={`p-5 ${card}`}>
      <div className="flex items-center gap-2.5">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-50 text-brand-orange-dark"><Icon name="calculator" className="h-4 w-4" /></span>
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Price a load</h3>
          <p className="text-xs text-slate-400">Estimate before you book</p>
        </div>
      </div>
      <div className="mt-4 flex items-stretch gap-3">
        <div className="flex flex-col items-center py-2">
          <span className="h-2.5 w-2.5 rounded-full bg-brand-orange" />
          <span className="my-1 w-px flex-1 border-l-2 border-dotted border-slate-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
        </div>
        <div className="flex-1 space-y-2.5">
          {num(from, setFrom, 'Pickup pincode', 6)}
          {num(to, setTo, 'Drop pincode', 6)}
        </div>
      </div>
      <div className="relative mt-2.5">
        {num(kg, setKg, 'Total weight', 5)}
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400">kg</span>
      </div>
      <div className={`mt-3 rounded-xl px-4 py-3 ${quote ? 'bg-gradient-to-br from-orange-50 to-amber-50 ring-1 ring-orange-100' : 'bg-slate-50'}`}>
        {quote ? (
          <>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-semibold tabular-nums text-slate-900">₹{quote.cost.toLocaleString('en-IN')}</span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 shadow-soft">{quote.days}–{quote.days + 1} days</span>
            </div>
            <div className="mt-1 text-[11px] text-slate-400">Demo values — final price follows your rate card.</div>
          </>
        ) : (
          <div className="text-xs text-slate-400">Fill both pincodes and the weight to see a price.</div>
        )}
      </div>
    </div>
  )
}

// ───────────────────────── Page ─────────────────────────
export default function ClientHome() {
  const { user, verifyClient } = useAuth()
  const first = (user.contact ?? user.name).split(' ')[0]
  const mine = PICKUPS_SEED.filter((p) => p.clientName === user.name)
  const n = (...s) => mine.filter((p) => s.includes(p.status)).length
  const counts = [
    { label: 'Waiting for pickup', n: n(PICKUP_STATUS.CREATED, PICKUP_STATUS.ASSIGNED), stroke: 'stroke-amber-400', dot: 'bg-amber-400' },
    { label: 'On the way', n: n(PICKUP_STATUS.ARRIVED, PICKUP_STATUS.STARTED, PICKUP_STATUS.IN_PROGRESS, PICKUP_STATUS.COMPLETED), stroke: 'stroke-sky-500', dot: 'bg-sky-500' },
    { label: 'Reached our hub', n: n(PICKUP_STATUS.AT_HUB, PICKUP_STATUS.DROPPED), stroke: 'stroke-emerald-500', dot: 'bg-emerald-500' },
  ]
  const rail = (
    <div className="space-y-6">
      <QuoteCard />
      <ContactCard />
    </div>
  )
  const frame = (main) => (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">{main}</div>
      {rail}
    </div>
  )

  // 1 — new client, not verified yet
  if (!user.verified) {
    return (
      <div className="space-y-6">
        <Hero eyebrow="New to FLOW" title={`Let's get ${user.name} road-ready, ${first}`} sub="Three stops between you and your first delivery. You are at the first one.">
          <div className="mt-6 rounded-2xl bg-black/20 px-6 py-4 ring-1 ring-white/10">
            <RoadMap nodes={SETUP_ROAD} at={0} dark />
          </div>
        </Hero>
        {frame(
          <>
            <VerifyCard onVerified={verifyClient} />
            <PerkRow perks={PERKS} />
          </>,
        )}
      </div>
    )
  }

  // 2 — verified, nothing booked yet
  if (mine.length === 0) {
    return (
      <div className="space-y-6">
        <Hero
          eyebrow="Business verified"
          title="You're cleared to ship — send your first pickup"
          sub="Choose your pickup site, tell us the boxes and weight, pick a slot. We handle the rest."
          footer={
            <Link to="/order-module/create-order" className="inline-flex items-center gap-2 rounded-xl bg-brand-orange px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-orange-dark">
              <Icon name="plus" className="h-4 w-4" /> Book a pickup
            </Link>
          }
        >
          <div className="mt-6 rounded-2xl bg-black/20 px-6 py-4 ring-1 ring-white/10">
            <RoadMap nodes={SETUP_ROAD} at={1} dark />
          </div>
        </Hero>
        {frame(<PerkRow perks={PERKS} />)}
      </div>
    )
  }

  // 3 — active client
  const open = mine.filter((p) => roadIndex(p.status) < 3)
  const list = (open.length ? open : mine).slice(0, 5)
  return (
    <div className="space-y-6">
      <Hero eyebrow={user.name} title={`Good to see you, ${first}`} sub={open.length ? `${open.length} pickup${open.length === 1 ? ' is' : 's are'} on the road right now.` : 'All your pickups have reached the hub.'}>
        <div className="mt-6 grid max-w-xl grid-cols-3 gap-3">
          <Glass label="Waiting" value={counts[0].n} tone="text-amber-300" />
          <Glass label="On the way" value={counts[1].n} tone="text-sky-300" />
          <Glass label="At hub" value={counts[2].n} tone="text-emerald-300" />
        </div>
      </Hero>
      {frame(
        <>
          <div className={`flex flex-wrap items-center gap-8 p-6 ${card}`}>
            <Donut counts={counts} />
            <div className="min-w-[200px] flex-1">
              <h2 className="text-sm font-semibold text-slate-900">Where your pickups stand</h2>
              <div className="mt-4 space-y-3">
                {counts.map((c) => (
                  <div key={c.label} className="flex items-center gap-3">
                    <span className={`h-3 w-3 rounded-full ${c.dot}`} />
                    <span className="flex-1 text-sm text-slate-600">{c.label}</span>
                    <span className="text-sm font-semibold tabular-nums text-slate-900">{c.n}</span>
                  </div>
                ))}
              </div>
              <Link to="/order-module/my-orders" className={`${btnSecondary} mt-5`}>See all pickups</Link>
            </div>
          </div>

          <div className={card}>
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-sm font-semibold text-slate-900">{open.length ? 'On the road' : 'Recent pickups'}</h2>
              <Link to="/order-module/create-order" className={`${btnPrimary} !px-3 !py-1.5 text-xs`}><Icon name="plus" className="h-3.5 w-3.5" /> New pickup</Link>
            </div>
            <div className="divide-y divide-slate-100">
              {list.map((p) => (
                <div key={p.id} className="px-6 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-semibold text-slate-900">{p.id}</span>
                      <span className="ml-2 text-xs text-slate-400">{p.consignor?.city} → {p.dropMiniHubName || 'hub not set'} · {p.estWeightKg} kg</span>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${PICKUP_STATUS_BADGE[p.status]}`}>{PICKUP_STATUS_LABEL[p.status]}</span>
                  </div>
                  <div className="mx-auto mt-3 max-w-md"><RoadMap nodes={PICKUP_ROAD} at={roadIndex(p.status)} compact /></div>
                </div>
              ))}
            </div>
          </div>
        </>,
      )}
    </div>
  )
}
