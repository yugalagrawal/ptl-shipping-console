import BackButton from '../../components/BackButton.jsx'
import Icon from '../../components/Icon.jsx'
import { card } from '../../components/ui.js'

// What the page will do, in four steps — shown faded as a "coming soon" preview.
const STEPS = [
  { icon: 'plus', title: 'Add a lead', note: 'A company that might become a partner' },
  { icon: 'mail', title: 'Follow up', note: 'Calls, emails and notes in one place' },
  { icon: 'approve', title: 'Win the deal', note: 'The lead agrees to partner with us' },
  { icon: 'onboarding', title: 'Onboard', note: 'Becomes a partner in Partner Onboarding' },
]

export default function PartnerProspects() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <BackButton />
        <div className="flex items-center gap-2">
          <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Partner Prospects</h1>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Coming soon</span>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">Where supply executives register partner leads and track them through to conversion.</p>
      </div>

      <div className={`px-8 py-10 ${card}`}>
        <h2 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-slate-900">Track possible partners before they become partners.</h2>
        <p className="mt-3 max-w-xl text-lg text-slate-500">One place for every lead, from the first call to onboarding.</p>
      </div>

      <div className="relative">
        <div className="pointer-events-none grid select-none gap-4 opacity-45 sm:grid-cols-4" aria-hidden="true">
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
