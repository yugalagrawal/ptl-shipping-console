import BackButton from '../../components/BackButton.jsx'
import Icon from '../../components/Icon.jsx'
import { card } from '../../components/ui.js'

// What the page will do, in three steps — shown faded as a "coming soon" preview.
const STEPS = [
  { icon: 'search', title: 'Pick a partner', note: 'Search by name, city or type' },
  { icon: 'settings', title: 'Set standard terms', note: 'Commercial and operational rules' },
  { icon: 'approve', title: 'Apply', note: 'Used wherever the partner is booked' },
]

export default function PartnerConfiguration() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <BackButton />
        <div className="flex items-center gap-2">
          <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Partner Configuration</h1>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Coming soon</span>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">Standard terms and configuration for every partner.</p>
      </div>

      <div className={`px-8 py-10 ${card}`}>
        <h2 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-slate-900">One place for every partner's terms.</h2>
        <p className="mt-3 max-w-xl text-lg text-slate-500">Still being scoped — which commercial and operational terms need standardising per partner.</p>
      </div>

      <div className="relative">
        <div className="pointer-events-none grid select-none gap-4 opacity-45 sm:grid-cols-3" aria-hidden="true">
          {STEPS.map((s, i) => (
            <div key={s.title} className={`relative p-6 ${card}`}>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange-dark">
                <Icon name={s.icon} className="h-6 w-6" />
              </span>
              <div className="mt-4 text-xl font-semibold text-slate-900">{s.title}</div>
              <div className="mt-1 text-sm text-slate-500">{s.note}</div>
              {i < STEPS.length - 1 && (
                <span className="absolute -right-3.5 top-1/2 z-10 hidden h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-white text-slate-400 shadow-soft ring-1 ring-slate-200 sm:flex">
                  <Icon name="chevron" className="h-4 w-4 -rotate-90" />
                </span>
              )}
            </div>
          ))}
        </div>
        <div className="pointer-events-none absolute inset-x-0 -top-10 flex justify-center">
          <span className="-rotate-6 rounded-2xl bg-white/85 px-8 py-2.5 text-5xl font-extrabold uppercase tracking-tight text-slate-700/80 shadow-soft ring-1 ring-slate-200">
            Coming soon
          </span>
        </div>
      </div>
    </div>
  )
}
