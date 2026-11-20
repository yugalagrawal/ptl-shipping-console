import { Link } from 'react-router-dom'
import Icon from '../../components/Icon.jsx'
import { card, btnSecondary } from '../../components/ui.js'
import { RoadMap, Hero, VerifyCard, PerkRow, ContactCard, Glass } from '../../components/portalParts.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { PARTNERS } from '../../data/partners.js'
import { FLEET_SEED, VEHICLE_STATUS, VEHICLE_STATUS_LABEL } from '../../data/fleet.js'
import { TRIPS_SEED, initTripsSeed, TRIP_STATUS, TRIP_STATUS_LABEL, TRIP_STATUS_BADGE } from '../../data/trips.js'
import { LT_USERS } from '../../data/users.js'

const SETUP_ROAD = [
  { label: 'Verify business', icon: 'shield' },
  { label: 'Add your fleet', icon: 'truck' },
  { label: 'Get your first trip', icon: 'route' },
]

const PERKS = [
  { icon: 'route', title: 'Steady loads', note: 'Regular trips on lanes that match your trucks.', tone: 'from-orange-400 to-brand-orange' },
  { icon: 'tracking', title: 'Every trip in view', note: 'Follow each load from departure to delivery.', tone: 'from-sky-400 to-sky-600' },
  { icon: 'invoice', title: 'Clear payouts', note: 'Trips and invoices lined up in one place.', tone: 'from-emerald-400 to-emerald-600' },
]

const READY_LIST = [
  { icon: 'file', title: 'Vehicle RC', note: 'Registration certificate for every truck' },
  { icon: 'user', title: 'Driver details', note: 'Name, phone and driving licence' },
  { icon: 'shield', title: 'Insurance & permit', note: 'Valid cover and national permit' },
]

// Demo only: ties each seeded partner to one of the vendors that already own
// trips and vehicles in the sample data, so their home isn't empty.
const DEMO_VENDOR = {
  'Speedex Logistics': 'Chennai Freight Carriers',
  'Bhiwandi Cargo Movers': 'Kumar Roadlines',
  'Nair Freight Franchise': 'Sri Ganesh Transport',
}

const fmtDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')

// A lane drawn as a short road: origin, a truck sitting along it by how full the truck is, destination.
function LaneRoad({ lane, fill, delivered }) {
  const [from, to] = lane.split('→').map((x) => x.trim())
  return (
    <div className="flex items-center gap-3">
      <div className="w-32 min-w-0 text-right text-xs font-medium text-slate-700"><div className="truncate">{from}</div></div>
      <div className="relative h-8 flex-1">
        <span className="absolute left-0 right-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full bg-slate-200" />
        <span className={`absolute left-0 top-1/2 h-0.5 -translate-y-1/2 rounded-full ${delivered ? 'bg-emerald-400' : 'bg-gradient-to-r from-emerald-400 to-brand-orange'}`} style={{ width: delivered ? '100%' : `${Math.min(92, Math.max(8, fill))}%` }} />
        <span className="absolute left-0 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-emerald-500" />
        <span className={`absolute right-0 top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full ${delivered ? 'bg-emerald-500' : 'bg-slate-300'}`} />
        {!delivered && (
          <span className="absolute top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-brand-orange text-white shadow-soft ring-4 ring-orange-100" style={{ left: `calc(${Math.min(92, Math.max(8, fill))}% - 14px)` }}>
            <Icon name="truck" className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <div className="w-32 min-w-0 text-xs font-medium text-slate-700"><div className="truncate">{to ?? '—'}</div></div>
    </div>
  )
}

function ContractCard({ partner }) {
  const b = partner?.details?.billing
  if (!b?.contractEnd) return null
  const start = new Date(b.contractStart).getTime()
  const end = new Date(b.contractEnd).getTime()
  const now = Date.now()
  const used = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100))
  const days = Math.ceil((end - now) / 864e5)
  const tone = days < 0 ? 'text-rose-600' : days <= 60 ? 'text-amber-600' : 'text-emerald-600'
  return (
    <div className={`p-5 ${card}`}>
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Your contract</h3>
        <span className={`text-xs font-semibold ${tone}`}>{days < 0 ? `Ended ${-days}d ago` : `${days} days left`}</span>
      </div>
      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${days < 0 ? 'bg-rose-400' : days <= 60 ? 'bg-amber-400' : 'bg-gradient-to-r from-emerald-400 to-emerald-500'}`} style={{ width: `${used}%` }} />
      </div>
      <div className="mt-2 flex justify-between text-[11px] text-slate-400">
        <span>{fmtDate(b.contractStart)}</span>
        <span>{fmtDate(b.contractEnd)}</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-sm">
        <div><div className="text-xs text-slate-400">Billing</div><div className="font-medium text-slate-800">{b.billingPeriod || '—'}</div></div>
        <div><div className="text-xs text-slate-400">Partner type</div><div className="font-medium text-slate-800">{partner.type}</div></div>
      </div>
    </div>
  )
}

export default function PartnerHome() {
  const { user, verifyClient } = useAuth()
  const first = (user.contact ?? user.name).split(' ')[0]
  const partner = PARTNERS.find((p) => p.organisationName === user.name)
  initTripsSeed()
  const vendor = DEMO_VENDOR[user.name] ?? user.name
  const trips = TRIPS_SEED.filter((t) => t.vehicle?.vendorName === vendor)
  const fleet = FLEET_SEED.filter((v) => v.vendorName === vendor)
  const onRoad = trips.filter((t) => t.status === TRIP_STATUS.IN_TRANSIT).length
  const delivered = trips.filter((t) => t.status === TRIP_STATUS.DELIVERED).length
  const rep = LT_USERS[0]
  const rail = (
    <div className="space-y-6">
      <ContractCard partner={partner} />
      <ContactCard />
    </div>
  )
  const frame = (main, railOverride) => (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-6">{main}</div>
      {railOverride ?? rail}
    </div>
  )
  const contactOnly = <ContactCard />

  // 1 — new partner, not verified
  if (!user.verified) {
    return (
      <div className="space-y-6">
        <Hero eyebrow="Welcome, partner" title={`Let's get ${user.name} onto the road, ${first}`} sub="Three stops between you and your first trip. You are at the first one.">
          <div className="mt-6 rounded-2xl bg-black/20 px-6 py-4 ring-1 ring-white/10">
            <RoadMap nodes={SETUP_ROAD} at={0} dark />
          </div>
        </Hero>
        {frame(
          <>
            <VerifyCard onVerified={verifyClient} />
            <PerkRow perks={PERKS} />
          </>,
          contactOnly,
        )}
      </div>
    )
  }

  // 2 — verified, no fleet or trips yet
  if (!trips.length && !fleet.length) {
    return (
      <div className="space-y-6">
        <Hero
          eyebrow="Business verified"
          title="You're in — let's bring your fleet on board"
          sub="Share your vehicles and drivers with our team and your first trip is not far behind."
          footer={
            <a href={`mailto:${rep.email}`} className="inline-flex items-center gap-2 rounded-xl bg-brand-orange px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-orange-dark">
              <Icon name="mail" className="h-4 w-4" /> Send fleet details
            </a>
          }
        >
          <div className="mt-6 rounded-2xl bg-black/20 px-6 py-4 ring-1 ring-white/10">
            <RoadMap nodes={SETUP_ROAD} at={1} dark />
          </div>
        </Hero>
        {frame(
          <div className={`p-6 ${card}`}>
            <h2 className="text-sm font-semibold text-slate-900">Keep these ready</h2>
            <p className="mt-1 text-xs text-slate-500">Have them handy when you reach out — it speeds up onboarding your trucks.</p>
            <div className="mt-5 grid gap-4 sm:grid-cols-3">
              {READY_LIST.map((r) => (
                <div key={r.title} className="rounded-2xl bg-slate-50 p-4">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-orange-dark shadow-soft"><Icon name={r.icon} className="h-5 w-5" /></span>
                  <div className="mt-3 text-sm font-semibold text-slate-900">{r.title}</div>
                  <p className="mt-1 text-xs text-slate-500">{r.note}</p>
                </div>
              ))}
            </div>
          </div>,
          contactOnly,
        )}
      </div>
    )
  }

  // 3 — active partner
  const shown = [...trips].sort((a, b) => (a.status === TRIP_STATUS.IN_TRANSIT ? -1 : 1) - (b.status === TRIP_STATUS.IN_TRANSIT ? -1 : 1)).slice(0, 5)
  const dot = { [VEHICLE_STATUS.AVAILABLE]: 'bg-emerald-500', [VEHICLE_STATUS.ON_TRIP]: 'bg-sky-500', [VEHICLE_STATUS.MAINTENANCE]: 'bg-amber-400' }
  return (
    <div className="space-y-6">
      <Hero eyebrow={partner?.type ?? 'Partner'} title={`Good to see you, ${first}`} sub={onRoad ? `${onRoad} of your trucks ${onRoad === 1 ? 'is' : 'are'} on the road right now.` : 'None of your trucks are on a trip right now.'}>
        <div className="mt-6 grid max-w-xl grid-cols-3 gap-3">
          <Glass label="On the road" value={onRoad} tone="text-sky-300" />
          <Glass label="Delivered" value={delivered} tone="text-emerald-300" />
          <Glass label="Your trucks" value={fleet.length} tone="text-amber-300" />
        </div>
      </Hero>
      {frame(
        <>
          <div className={card}>
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <h2 className="text-sm font-semibold text-slate-900">Your trips</h2>
              <Link to="/trip-management/tracking" className={`${btnSecondary} !px-3 !py-1.5 text-xs`}>Open tracking</Link>
            </div>
            {shown.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-slate-400">No trips yet.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {shown.map((t) => (
                  <div key={t.id} className="px-6 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-sm font-semibold text-slate-900">{t.id}</span>
                        <span className="ml-2 text-xs text-slate-400">{t.vehicle.regNo} · {t.vehicle.driverName} · {t.weightKg.toLocaleString('en-IN')} kg</span>
                      </div>
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${TRIP_STATUS_BADGE[t.status]}`}>{TRIP_STATUS_LABEL[t.status]}</span>
                    </div>
                    <div className="mt-3"><LaneRoad lane={t.lane} fill={t.utilization} delivered={t.status === TRIP_STATUS.DELIVERED} /></div>
                    <div className="mt-2 text-right text-[11px] text-slate-400">
                      {t.status === TRIP_STATUS.DELIVERED ? `Delivered ${t.deliveredAt}` : `ETA ${t.eta}`} · truck {t.utilization}% full
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={`p-6 ${card}`}>
            <h2 className="text-sm font-semibold text-slate-900">Your fleet</h2>
            {fleet.length === 0 ? (
              <p className="mt-3 text-sm text-slate-400">No vehicles linked yet.</p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {fleet.map((v) => (
                  <div key={v.id} className="flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3.5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-500 shadow-soft"><Icon name="truck" className="h-5 w-5" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-slate-900">{v.regNo}</div>
                      <div className="truncate text-xs text-slate-400">{v.type} · {v.driverName}</div>
                    </div>
                    <span className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                      <span className={`h-2 w-2 rounded-full ${dot[v.status] ?? 'bg-slate-300'}`} />
                      {VEHICLE_STATUS_LABEL[v.status]}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>,
      )}
    </div>
  )
}
