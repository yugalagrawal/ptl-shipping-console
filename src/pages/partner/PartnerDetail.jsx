import { Link, useParams } from 'react-router-dom'
import BackButton from '../../components/BackButton.jsx'
import Icon from '../../components/Icon.jsx'
import PartnerOnboardingSummary from '../../components/PartnerOnboardingSummary.jsx'
import { ClientTile } from '../../components/clientList.jsx'
import { card, btnSecondary } from '../../components/ui.js'
import { PARTNERS } from '../../data/partners.js'

const lbl = 'text-[11px] font-semibold uppercase tracking-wider text-slate-400'

function SummaryField({ label, value, href }) {
  return (
    <div>
      <div className="whitespace-nowrap text-xs text-slate-400">{label}</div>
      {href && value ? (
        <a href={href} className="block whitespace-nowrap text-sm font-medium text-slate-900 hover:text-brand-orange-dark">{value}</a>
      ) : (
        <div className="whitespace-nowrap text-sm font-medium text-slate-900">{value || '—'}</div>
      )}
    </div>
  )
}

function ViewLink({ file }) {
  if (!file) return <span className="text-sm text-slate-400">NA</span>
  return (
    <a href={URL.createObjectURL(file)} target="_blank" rel="noreferrer" className="text-sm font-medium text-brand-orange-dark hover:underline">
      View
    </a>
  )
}

function fmtDate(iso) {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
}

// Detail view for one onboarded partner — same layout as Client Details:
// summary card on top (identity, POC, contract), then the collapsible onboarding sections.
export default function PartnerDetail() {
  const { partnerId } = useParams()
  const partner = PARTNERS.find((p) => p.id === partnerId)

  if (!partner) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <BackButton />
        <div className={`p-8 text-center text-sm text-slate-400 ${card}`}>No partner found for "{partnerId}".</div>
      </div>
    )
  }

  const d = partner.details
  const billing = d?.billing ?? {}
  const gstins = d?.identifications ?? []
  const pan = d?.partner?.pan
  const panDoc = d?.documents?.find((x) => x.type === 'PAN Card')?.file
  const otherDocs = (d?.documents ?? []).filter((x) => x.type !== 'PAN Card' && x.type !== 'GST Certificate')
  const contractEnd = billing.contractEnd
  const daysLeft = contractEnd ? Math.ceil((new Date(contractEnd).setHours(23, 59, 59) - Date.now()) / 864e5) : null
  const expiry =
    daysLeft === null || Number.isNaN(daysLeft)
      ? null
      : daysLeft < 0
        ? { text: `expired ${-daysLeft} days ago`, tone: 'text-rose-600' }
        : { text: daysLeft === 0 ? 'expires today' : `expiring in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`, tone: daysLeft <= 60 ? 'text-amber-600' : 'text-slate-500' }
  const active = partner.status === 'Active'

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-10">
      <div>
        <BackButton />
        <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Partner details</h1>
        <p className="mt-0.5 text-xs text-slate-500">Onboarding details for this partner.</p>
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-slate-200/70">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 items-center gap-3">
            <ClientTile name={partner.organisationName} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold tracking-tight text-slate-900">{partner.organisationName}</h2>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">{partner.type}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${active ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>{partner.status}</span>
              </div>
              <div className="text-xs text-slate-400">
                <span className="font-medium tabular-nums text-slate-600">{partner.id}</span> · {partner.city || '—'}
              </div>
            </div>
          </div>
          {d && (
          <div className="sm:text-right">
              <div className={lbl}>Contract range</div>
              <div className="mt-0.5 text-sm">
                <span className="font-semibold text-slate-900">
                  {fmtDate(billing.contractStart) || '—'} – {fmtDate(contractEnd) || '—'}
                </span>
                {expiry && <span className={`ml-1.5 font-medium ${expiry.tone}`}>({expiry.text})</span>}
              </div>
            </div>
          )}
        </div>

        <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 lg:grid-cols-[1fr_auto]">
          <div className="rounded-xl bg-slate-50 px-4 py-3">
            <div className="text-sm font-semibold text-slate-700">Partner POC:</div>
            <div className="mt-2 grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
              <SummaryField label="Name" value={partner.pocName} />
              <SummaryField label="Phone" value={partner.pocPhone} href={partner.pocPhone && partner.pocPhone !== '—' ? `tel:${partner.pocPhone.replace(/\s/g, '')}` : undefined} />
              <SummaryField label="Email" value={partner.orgEmail} href={partner.orgEmail && partner.orgEmail !== '—' ? `mailto:${partner.orgEmail}` : undefined} />
            </div>
          </div>
          <div className="flex flex-col justify-end rounded-xl bg-slate-50 px-4 py-3">
            <Link to={`/partner-module/email-logs?partner=${partner.id}`} className={`${btnSecondary} w-full`}>
              <Icon name="mail" className="h-4 w-4" />
              View Partner Email Logs
            </Link>
          </div>
        </div>

        {d && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <div className={lbl}>Partner Identity</div>
            <div className="mt-2 flex flex-wrap gap-x-8 gap-y-3">
              <div>
                <div className="text-xs text-slate-400">PAN number</div>
                <div className="flex items-center gap-2 whitespace-nowrap text-sm">
                  <span className="font-medium tabular-nums text-slate-900">{pan || '—'}</span>
                  <ViewLink file={panDoc} />
                </div>
              </div>
              {otherDocs.map((doc) => (
                <div key={doc.id}>
                  <div className="text-xs text-slate-400">{doc.type}</div>
                  <ViewLink file={doc.file} />
                </div>
              ))}
            </div>

            {gstins.length > 0 && (
              <div className="mt-4 overflow-x-auto rounded-lg ring-1 ring-slate-200">
                <table className="w-full min-w-[560px] border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {['GSTIN', 'State', 'City', 'Pincode'].map((h) => (
                        <th key={h} className="border-b border-r border-slate-200 px-3 py-2 last:border-r-0">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {gstins.map((g, i) => (
                      <tr key={g.id ?? i} className="text-slate-800">
                        <td className="whitespace-nowrap border-b border-r border-slate-200 px-3 py-2">
                          <span className="mr-3 font-medium tabular-nums">{g.idNumber || '—'}</span>
                          <ViewLink file={g.document} />
                        </td>
                        <td className="border-b border-r border-slate-200 px-3 py-2">{g.state || '—'}</td>
                        <td className="border-b border-r border-slate-200 px-3 py-2">{g.city || '—'}</td>
                        <td className="border-b border-slate-200 px-3 py-2 tabular-nums">{g.pincode || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      <PartnerOnboardingSummary partner={partner} sectioned />
    </div>
  )
}
