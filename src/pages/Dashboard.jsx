import { useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { Seg } from './birdview/ui.jsx'
import BusinessTab from './birdview/BusinessTab.jsx'
import OpsTab from './birdview/OpsTab.jsx'

const TABS = [['business', 'Business Dashboard'], ['ops', 'Operations Dashboard']]

// The six functions people open most. Visual shortcuts only, no numbers.
const ACTIONS = [
  { key: 'create-order', to: '/order-module/create-order', icon: 'order', title: 'Create Pickup', tag: 'Book a pickup', tone: 'orange' },
  { key: 'create-docket', to: '/docket-module/create-docket', icon: 'invoice', title: 'Create Docket', tag: 'Raise a docket', tone: 'blue' },
  { key: 'my-orders', to: '/order-module/my-orders', icon: 'grid', title: 'Pickup Dashboard', tag: 'Track every pickup', tone: 'teal' },
  { key: 'docket-dashboard', to: '/docket-module/dashboard', icon: 'file', title: 'Docket Dashboard', tag: 'Dockets ready for trip', tone: 'violet' },
  { key: 'client-onboarding', to: '/client-module/onboarding', icon: 'onboarding', title: 'Client Onboarding', tag: 'Add and activate clients', tone: 'rose' },
  { key: 'trip-ops-overview', to: '/trip-management/trip-ops/overview', icon: 'truck', title: 'Trip Ops', tag: 'Plan and dispatch trips', tone: 'amber' },
]
const TONES = {
  orange: 'bg-orange-50 text-brand-orange-dark group-hover:bg-brand-orange group-hover:text-white',
  rose: 'bg-rose-50 text-rose-600 group-hover:bg-rose-500 group-hover:text-white',
  teal: 'bg-teal-50 text-teal-700 group-hover:bg-teal-600 group-hover:text-white',
  blue: 'bg-blue-50 text-blue-600 group-hover:bg-blue-500 group-hover:text-white',
  violet: 'bg-violet-50 text-violet-600 group-hover:bg-violet-500 group-hover:text-white',
  amber: 'bg-amber-50 text-amber-600 group-hover:bg-amber-500 group-hover:text-white',
}

export default function Dashboard() {
  const { can } = useAuth()
  const [tab, setTab] = useState(() => {
    try { return sessionStorage.getItem('birdview-tab') || 'business' } catch { return 'business' }
  })
  const pick = (k) => {
    setTab(k)
    try { sessionStorage.setItem('birdview-tab', k) } catch { /* ignore */ }
  }
  return (
    <div className="mx-auto max-w-[1500px] space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Birdview</h1>
          <p className="mt-0.5 text-xs text-slate-500">The business and the network on one page, from revenue to profit and from pickup to delivery.</p>
        </div>
        <Seg value={tab} onChange={pick} options={TABS} size="lg" />
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        {ACTIONS.map((t) => {
          const allowed = can(t.key)
          const Tag = allowed ? Link : 'div'
          return (
            <Tag key={t.key} {...(allowed ? { to: t.to } : {})}
              className={`group flex flex-col items-center rounded-2xl border border-slate-200/70 bg-white px-3 py-5 text-center shadow-soft ${allowed ? 'transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md' : 'opacity-45'}`}>
              <span className={`flex h-14 w-14 items-center justify-center rounded-2xl transition-colors ${TONES[t.tone]}`}>
                <Icon name={t.icon} className="h-7 w-7" />
              </span>
              <span className="mt-3 text-sm font-semibold text-slate-900">{t.title}</span>
              <span className="mt-0.5 text-[11px] text-slate-500">{t.tag}</span>
            </Tag>
          )
        })}
      </div>
      {tab === 'business' ? <BusinessTab /> : <OpsTab />}
    </div>
  )
}
