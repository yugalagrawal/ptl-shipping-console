import { useState } from 'react'
import { Seg } from './birdview/ui.jsx'
import BusinessTab from './birdview/BusinessTab.jsx'
import OpsTab from './birdview/OpsTab.jsx'

const TABS = [['business', 'Business Dashboard'], ['ops', 'Operations Dashboard']]

export default function Dashboard() {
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
      {tab === 'business' ? <BusinessTab /> : <OpsTab />}
    </div>
  )
}
