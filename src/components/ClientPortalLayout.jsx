import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Icon from './Icon.jsx'
import Topbar from './Topbar.jsx'
import flowLogo from '../assets/flow-logo.svg'

// Client and Partner personas only — same shell as the console (navy left bar + top bar),
// trimmed to what a client needs. Until the account is verified every
// destination except Home is locked.
const CLIENT_NAV = [
  { key: 'home', label: 'Home', to: '/portal', icon: 'dashboard', end: true },
  { key: 'create', label: 'Create Pickup', to: '/order-module/create-order', icon: 'order' },
  { key: 'pickups', label: 'My Pickups', to: '/order-module/my-orders', icon: 'grid' },
  { key: 'track', label: 'Trip Tracking', to: '/trip-management/tracking', icon: 'tracking' },
  { key: 'past', label: 'Past Trips', to: '/trip-management/past-trips', icon: 'history' },
  { key: 'invoices', label: 'Invoicing', to: '/finance-management/invoicing', icon: 'invoice' },
]

const Lock = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
    <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
    <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
  </svg>
)

const PARTNER_NAV = [
  { key: 'home', label: 'Home', to: '/partner-portal', icon: 'dashboard', end: true },
  { key: 'track', label: 'Trip Tracking', to: '/trip-management/tracking', icon: 'tracking' },
  { key: 'past', label: 'Past Trips', to: '/trip-management/past-trips', icon: 'history' },
  { key: 'invoices', label: 'Invoicing', to: '/finance-management/invoicing', icon: 'invoice' },
]

function itemClass(isActive) {
  return `group flex flex-1 items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors ${
    isActive ? 'bg-white/10 font-medium text-white' : 'text-slate-300/80 hover:bg-white/5 hover:text-white'
  }`
}

export default function ClientPortalLayout() {
  const { user } = useAuth()
  const locked = !user.verified
  const isPartner = user.persona === 'partner'
  const NAV = isPartner ? PARTNER_NAV : CLIENT_NAV

  return (
    <div className="flex h-screen">
      <aside className="flex h-screen w-[260px] shrink-0 flex-col bg-brand-navy text-slate-300">
        <div className="px-5 pb-3 pt-4">
          <img src={flowLogo} alt="FLOW by LetsTransport" className="h-auto w-[104px]" />
        </div>

        <div className="px-3 pb-2">
          {locked ? (
            <div className="flex items-center gap-2 rounded-xl bg-white/5 px-3 py-2.5 text-xs font-medium text-slate-300">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              Verify your business to start
            </div>
          ) : (
            <Link
              to={isPartner ? '/trip-management/tracking' : '/order-module/create-order'}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-brand-orange px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-orange-dark"
            >
              <Icon name={isPartner ? 'tracking' : 'plus'} className="h-4 w-4" />
              {isPartner ? 'Track my trips' : 'New pickup'}
            </Link>
          )}
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 pb-4 pt-1">
          {NAV.map((n) => {
            const off = locked && n.key !== 'home'
            if (off) {
              return (
                <div key={n.key} title="Verify your business to unlock" className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-500">
                  <Icon name={n.icon} />
                  <span className="flex-1">{n.label}</span>
                  <Lock />
                </div>
              )
            }
            return (
              <NavLink key={n.key} to={n.to} end={n.end} className={({ isActive }) => itemClass(isActive)}>
                {({ isActive }) => (
                  <>
                    <span className={isActive ? 'text-brand-orange-light' : 'text-slate-400 group-hover:text-slate-200'}><Icon name={n.icon} /></span>
                    {n.label}
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>
      </aside>

      <div className="flex flex-1 flex-col overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-y-auto p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
