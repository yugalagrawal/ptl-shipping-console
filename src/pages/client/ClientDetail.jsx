import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import BackButton from '../../components/BackButton.jsx'
import Icon from '../../components/Icon.jsx'
import ClientOnboardingSummary from '../../components/ClientOnboardingSummary.jsx'
import { ClientTile } from '../../components/clientList.jsx'
import { card, btnSecondary } from '../../components/ui.js'
import { RATE_CARDS, computeRateCardGrid } from '../../data/standardRateCards.js'
import { REGIONS, buildStandardRegionsFromSheet } from '../../data/geoMaster.js'
import { freshRegionId } from '../../data/regionMapping.js'
import { RegionMappingModal } from '../../components/ClientRegionFlow.jsx'
import { DEFAULT_ODA_RATES, getDefaultOdaEntries } from '../../data/odaPincodes.js'
import { TIER_BADGE, ZONES } from '../../data/pricing.js'
import { ModeTags } from '../../components/ModeSelect.jsx'
import { ACTIVE_CLIENTS_SEED, clientPricings, clientCodeFor } from '../../data/clients.js'
import { groupById } from '../../data/groups.js'
import { LT_USERS } from '../../data/users.js'

const lbl = 'text-[11px] font-semibold uppercase tracking-wider text-slate-400'

// Label above value; every contact field uses this so sizes stay uniform.
function SummaryField({ label, value, href, wrap }) {
  return (
    <div>
      <div className="whitespace-nowrap text-xs text-slate-400">{label}</div>
      {href && value ? (
        <a href={href} className="block whitespace-nowrap text-sm font-medium text-slate-900 hover:text-brand-orange-dark">{value}</a>
      ) : (
        <div className={`${wrap ? '' : 'whitespace-nowrap '}text-sm font-medium text-slate-900`}>{value || '—'}</div>
      )}
    </div>
  )
}

// Opens the uploaded file in a new tab; no file = muted "NA".
function ViewLink({ file }) {
  if (!file) return <span className="text-sm text-slate-400">NA</span>
  return (
    <a href={URL.createObjectURL(file)} target="_blank" rel="noreferrer" className="text-sm font-medium text-brand-orange-dark hover:underline">
      View
    </a>
  )
}

function IdRow({ label, value, file }) {
  return (
    <div>
      <div className="text-xs text-slate-400">{label}</div>
      <div className="flex items-center gap-2 whitespace-nowrap text-sm">
        {value !== undefined && <span className="font-medium tabular-nums text-slate-900">{value || '—'}</span>}
        <ViewLink file={file} />
      </div>
    </div>
  )
}

function fmtDate(iso) {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : ''
}

const inr = (v) => (v === '' || v == null || Number.isNaN(Number(v)) ? v : `₹${Number(v).toLocaleString('en-IN')}`)

const Block = ({ title, children }) => (
  <div className="mt-4 border-t border-slate-100 pt-4 first:mt-0 first:border-t-0 first:pt-0">
    {title && <div className={lbl}>{title}</div>}
    <div className={title ? 'mt-2' : ''}>{children}</div>
  </div>
)
const FieldGrid = ({ children, cols = 'lg:grid-cols-5' }) => <div className={`grid gap-x-6 gap-y-3 sm:grid-cols-2 ${cols}`}>{children}</div>

// The rate grid behind one pricing: a rate card's own grid, otherwise the client's standard matrix.
function rateGridFor(client, p) {
  const card = p.source === 'rate-card' ? RATE_CARDS.find((c) => c.code === p.cardCode) : null
  if (card) {
    const zones = card.zones ?? REGIONS.map((r) => r.name)
    return { zones, grid: computeRateCardGrid(card, p.discount ?? 0, {}) }
  }
  return { zones: ZONES, grid: ZONES.map((o) => ZONES.map((d) => client.matrix?.[o]?.[d])) }
}

function RateGrid({ client, pricing }) {
  const { zones, grid } = rateGridFor(client, pricing)
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-slate-50">
            <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wide text-slate-400">From ↓ To →</th>
            {zones.map((n) => (
              <th key={n} className="whitespace-nowrap px-2 py-2 text-center text-[10px] font-semibold text-slate-500">{n}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {zones.map((o, i) => (
            <tr key={o} className="border-t border-slate-100">
              <th className="whitespace-nowrap bg-slate-50 px-3 py-1.5 text-left font-semibold text-slate-700">{o}</th>
              {zones.map((d, j) => (
                <td key={d} className="px-2 py-1.5 text-center tabular-nums text-slate-700">{grid[i]?.[j] ?? '—'}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// The regions behind a pricing: the client's own when it built them, else the 13 standard ones from the sheet.
let STANDARD_REGIONS = null
const regionsOf = (p) => {
  if (p.regions?.length) return p.regions
  if (!STANDARD_REGIONS) STANDARD_REGIONS = buildStandardRegionsFromSheet(freshRegionId)
  return STANDARD_REGIONS
}

// "13 Regions · 36 States · 1,456 Cities"
function regionStats(p) {
  const regions = regionsOf(p)
  const states = new Set()
  let cities = 0
  regions.forEach((r) => (r.cities ?? []).forEach((c) => { states.add(c.state); cities += 1 }))
  return { regions: regions.length, states: states.size, cities }
}

// One rate card: name + coverage counts, "View region mapping", and an expander that reveals its rate grid.
function RateCardRow({ client, pricing, index }) {
  const [open, setOpen] = useState(false)
  const [showMap, setShowMap] = useState(false)
  const st = regionStats(pricing)
  return (
    <div className="rounded-lg ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">{index}</span>
        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900">
            {pricing.name}
            {pricing.isDefault && <span className="ml-2 text-xs font-normal text-slate-400">Default</span>}
            {pricing.modes?.length > 0 && <ModeTags modes={pricing.modes} className="ml-2 align-middle" />}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            {st.regions} {st.regions === 1 ? 'Region' : 'Regions'} · {st.states} {st.states === 1 ? 'State' : 'States'} · {st.cities.toLocaleString('en-IN')} {st.cities === 1 ? 'City' : 'Cities'}
            {pricing.intraRate != null && (
              <span title={Object.entries(pricing.intraByRegion ?? {}).map(([k, v]) => `${k}: ₹${v}/kg`).join('\n')}>
                {' '}· Intra-city ₹{pricing.intraRate}/kg{Object.keys(pricing.intraByRegion ?? {}).length > 0 && ` (+${Object.keys(pricing.intraByRegion).length} regions differ)`}
              </span>
            )}
            {pricing.cardCode && <span className="text-slate-400"> · {pricing.cardCode}</span>}
            {pricing.discount ? <span className="text-slate-400"> · {pricing.discount}% off</span> : null}
          </div>
        </div>
        </div>
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => setShowMap(true)} className="text-sm font-medium text-brand-orange-dark hover:underline">
            View region mapping
          </button>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Icon name="grid" className="h-4 w-4 text-slate-400" />
            {open ? 'Hide rate card' : 'View rate card'}
            <Icon name="chevron" className={`h-3.5 w-3.5 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>
      {open && (
        <div className="border-t border-slate-100">
          <RateGrid client={client} pricing={pricing} />
        </div>
      )}
      {showMap && (
        <RegionMappingModal name={`${client.name} · ${pricing.name}`} regions={regionsOf(pricing)} setRegions={() => {}} readOnly onCancel={() => setShowMap(false)} onSave={() => setShowMap(false)} />
      )}
    </div>
  )
}

function downloadOdaCsv(clientName, entries) {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = ['State,City,Pincode,ODA Type', ...entries.map((r) => [r.state, r.district || r.city, r.pincode, r.oda ?? 1].map(q).join(','))].join('\n')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = `${clientName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-oda-list.csv`
  a.click()
  URL.revokeObjectURL(a.href)
}

// Everything commercial, most important first: billing terms → pricing → CFT → documents.
function Commercials({ client }) {
  const [open, setOpen] = useState(true)
  const b = client.details?.billing ?? {}
  const pp = client.pricingProfile
  const pricings = clientPricings(client, (code) => RATE_CARDS.find((c) => c.code === code)?.name ?? code)
  const oda = pp?.oda ?? { none: false, pincodeCount: getDefaultOdaEntries().length, defaultRate: DEFAULT_ODA_RATES }
  const odaEntries = oda.entries ?? getDefaultOdaEntries()
  // One entry per billing document type (Agreement, Rate Card, Communications, Others), each with its files.
  const docs = [
    ...(b.billingDocuments ?? []).map((d) => ({ key: String(d.id), label: d.type, files: d.files ?? [] })),
    ...(client.details?.documents ?? []).filter((d) => ['Signed Contract', 'Post Dated Check'].includes(d.type)).map((d) => ({ key: `k${d.id}`, label: d.type, files: d.file ? [d.file] : [] })),
  ]
  const hasBank = b.bankAccountName || b.bankAccountNumber || b.bankBranch || b.bankIfsc

  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-slate-200/70">
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full items-center justify-between px-5 py-2.5 text-left">
        <span className="text-sm font-semibold text-slate-900">Commercials</span>
        <Icon name="chevron" className={`h-4 w-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="border-t border-slate-100 px-5 py-4">
          <Block>
            <FieldGrid cols="lg:grid-cols-6">
              <div className="sm:col-span-2">
                <SummaryField label="Contract date range" value={b.contractStart && b.contractEnd ? `${fmtDate(b.contractStart)} – ${fmtDate(b.contractEnd)}` : ''} />
              </div>
              <SummaryField label="Contract executed" value={fmtDate(b.contractExecutionDate)} />
              <SummaryField label="Billing period" value={b.billingPeriod} />
              <SummaryField label="Bill print format" value={b.billPrintFormat} />
              <SummaryField label="Credit limit" value={inr(b.creditLimit)} />
              {hasBank && <SummaryField label="Account name" value={b.bankAccountName} />}
              {hasBank && <SummaryField label="Account number" value={b.bankAccountNumber} />}
              {hasBank && <SummaryField label="Bank branch" value={b.bankBranch} />}
              {hasBank && <SummaryField label="IFSC code" value={b.bankIfsc} />}
            </FieldGrid>
            {docs.length > 0 && (
              <div className="mt-4 overflow-x-auto rounded-lg ring-1 ring-slate-200">
                <table className="w-full min-w-[480px] border-collapse text-sm">
                  <thead>
                    <tr className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <th className="w-[38%] border-b border-r border-slate-200 px-3 py-2">Document</th>
                      <th className="border-b border-r border-slate-200 px-3 py-2">File</th>
                      <th className="w-20 border-b border-slate-200 px-3 py-2">&nbsp;</th>
                    </tr>
                  </thead>
                  <tbody>
                    {docs.map((d, di) => {
                      const rows = d.files.length ? d.files : [null]
                      const lastDoc = di === docs.length - 1
                      return rows.map((f, i) => {
                        const lastRow = lastDoc && i === rows.length - 1
                        const bb = lastRow ? '' : 'border-b'
                        return (
                          <tr key={`${d.key}-${i}`}>
                            {i === 0 && (
                              <td rowSpan={rows.length} className={`${lastDoc ? '' : 'border-b'} border-r border-slate-200 px-3 py-2 align-top font-medium text-slate-800`}>
                                {d.label}
                              </td>
                            )}
                            <td className={`${bb} border-r border-slate-200 px-3 py-2 ${f ? 'text-slate-700' : 'text-slate-400'}`}>{f ? f.name : 'NA'}</td>
                            <td className={`${bb} border-slate-200 px-3 py-2`}>
                              {f && (
                                <a href={URL.createObjectURL(f)} target="_blank" rel="noreferrer" className="font-medium text-brand-orange-dark hover:underline">
                                  View
                                </a>
                              )}
                            </td>
                          </tr>
                        )
                      })
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Block>

          <Block title="Pricing">
            <div className="flex flex-wrap gap-x-10 gap-y-3">
              <SummaryField label="Client tier" value={client.tier} />
              <SummaryField label="Monthly Vol. Expectation" value={b.expectedVolumeKg ? `${b.expectedVolumeKg} ${b.volumeUnit ?? 'Kg'}` : ''} />
              <div>
                <div className="whitespace-nowrap text-xs text-slate-400">ODA list</div>
                <div className="flex items-center gap-3 whitespace-nowrap text-sm">
                  <span className="font-medium text-slate-900">{oda.none ? 'None' : `${Number(oda.pincodeCount).toLocaleString('en-IN')} pincodes`}</span>
                  {!oda.none && (
                    <button type="button" onClick={() => downloadOdaCsv(client.name, odaEntries)} className="inline-flex items-center gap-1 font-medium text-brand-orange-dark hover:underline">
                      <Icon name="download" className="h-3.5 w-3.5" />
                      Download CSV
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 text-xs text-slate-400">Rate Cards</div>
              <div className="space-y-2">
                {pricings.map((p, i) => (
                  <RateCardRow key={`${client.id}-${p.name}-${i}`} client={client} pricing={p} index={i + 1} />
                ))}
              </div>
            </div>
          </Block>

          {b.cftConversions?.length > 0 && (() => {
            const val = (r) => `${r.conversion || '5.5'} Kg`
            const main = b.cftConversions.filter((r) => ['Surface', 'Air'].includes(r.type))
            const rest = b.cftConversions.filter((r) => !['Surface', 'Air'].includes(r.type))
            return (
              <Block title={<>CFT to Kg conversion <span className="ml-1 font-normal normal-case tracking-normal text-slate-400">· 1 CFT equals</span></>}>
                <div className="flex flex-wrap items-center gap-x-12 gap-y-3">
                  {main.map((r) => (
                    <div key={r.id ?? r.type}>
                      <div className="text-xs text-slate-400">{r.type}</div>
                      <div className="text-xl font-semibold tracking-tight text-slate-900">{val(r)}</div>
                    </div>
                  ))}
                  {rest.length > 0 && (
                    <div className="space-y-0.5 border-l border-slate-200 pl-6 text-[11px] text-slate-400">
                      {rest.map((r) => (
                        <div key={r.id ?? r.type}>
                          {r.type} <span className="font-medium text-slate-500">{val(r)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Block>
            )
          })()}
        </div>
      )}
    </div>
  )
}

// Detail view for one activated client. Pricing is read-only by design: once a
// client clears both Sales and Finance approval its rate card is locked.
export default function ClientDetail() {
  const { clientId } = useParams()
  const client = ACTIVE_CLIENTS_SEED.find((c) => c.id === clientId)

  if (!client) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <BackButton />
        <div className={`p-8 text-center text-sm text-slate-400 ${card}`}>No client found for "{clientId}".</div>
      </div>
    )
  }

  const billing = client.details?.billing ?? {}
  const contact = client.details?.contact ?? {}
  const pocMobile = contact.pocMobile ? `${(contact.phoneCode ?? '').replace(/^\S+\s/, '')} ${contact.pocMobile}`.trim() : ''
  const gstins = client.details?.identifications ?? []
  const company = client.details?.company ?? {}
  // Identity (KYC) documents beyond PAN and GST certificate — contract / payment papers (Signed Contract, Post Dated Check) are billing, not identity.
  const BILLING_DOC_TYPES = ['PAN Card', 'GST Certificate', 'Signed Contract', 'Post Dated Check']
  const otherDocs = (client.details?.documents ?? []).filter((d) => !BILLING_DOC_TYPES.includes(d.type))
  const contractStart = billing.contractStart
  const contractEnd = billing.contractEnd ?? client.contractEnd
  const salesEmail = LT_USERS.find((u) => u.name === contact.salesPerson)?.email
  const daysLeft = contractEnd ? Math.ceil((new Date(contractEnd).setHours(23, 59, 59) - Date.now()) / 864e5) : null
  const expiry =
    daysLeft === null || Number.isNaN(daysLeft)
      ? null
      : daysLeft < 0
        ? { text: `expired ${-daysLeft} days ago`, tone: 'text-rose-600' }
        : { text: daysLeft === 0 ? 'expires today' : `expiring in ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'}`, tone: daysLeft <= 60 ? 'text-amber-600' : 'text-slate-500' }

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-10">
      <div>
        <BackButton />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Client details</h1>
            <p className="mt-0.5 text-xs text-slate-500">Onboarding details and locked pricing for this client.</p>
          </div>
          <Link to={`/client-module/client-configuration?client=${client.id}`} className={btnSecondary}>
            <Icon name="settings" className="h-4 w-4" />
            Client configuration
          </Link>
        </div>
      </div>

      <div className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-slate-200/70">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="flex min-w-0 items-center gap-3">
          <ClientTile name={client.name} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold tracking-tight text-slate-900">{client.name}</h2>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${TIER_BADGE[client.tier] ?? 'bg-slate-100 text-slate-600'}`}>{client.tier}</span>
            </div>
            <div className="text-xs text-slate-400">
              <span className="font-medium tabular-nums text-slate-600">{clientCodeFor(client.id, (id) => groupById(id)?.name)}</span>
            </div>
          </div>
          </div>
          <div className="sm:text-right">
            <div className={lbl}>Contract range</div>
            <div className="mt-0.5 text-sm">
              <span className="font-semibold text-slate-900">
                {fmtDate(contractStart) || '—'} – {fmtDate(contractEnd) || '—'}
              </span>
              {expiry && <span className={`ml-1.5 font-medium ${expiry.tone}`}>({expiry.text})</span>}
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 lg:grid-cols-[1fr_auto]">
          <div className="rounded-xl bg-slate-50 px-4 py-3">
            <div className="text-sm font-semibold text-slate-700">Client POC:</div>
            <div className="mt-2 grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-3">
              <SummaryField label="Name" value={contact.pocName} />
              <SummaryField label="Phone" value={pocMobile} href={contact.pocMobile ? `tel:${contact.pocMobile}` : undefined} />
              <SummaryField label="Email" value={contact.pocEmail} href={contact.pocEmail ? `mailto:${contact.pocEmail}` : undefined} />
              <SummaryField label="Ops email" value={contact.opsEmail} href={contact.opsEmail ? `mailto:${contact.opsEmail}` : undefined} />
              <SummaryField label="Finance email" value={contact.financeEmail} href={contact.financeEmail ? `mailto:${contact.financeEmail}` : undefined} />
            </div>
          </div>
          <div className="flex flex-col rounded-xl bg-slate-50 px-4 py-3">
            <div className="text-sm font-semibold text-slate-700">LT Sales POC:</div>
            <div className="mt-2 flex gap-x-6">
              <SummaryField label="Name" value={contact.salesPerson} />
              <SummaryField label="Email" value={salesEmail} href={salesEmail ? `mailto:${salesEmail}` : undefined} />
            </div>
            <Link to={`/client-module/email-logs?client=${client.id}`} className={`${btnSecondary} mt-auto w-full`}>
              <Icon name="mail" className="h-4 w-4" />
              View Client Email Logs
            </Link>
          </div>
        </div>

        <div className="mt-4 border-t border-slate-100 pt-4">
          <div className={lbl}>Client Identity</div>
          <div className="mt-2 flex flex-wrap gap-x-8 gap-y-3">
            <IdRow label="PAN number" value={company.pan} file={company.panDocument} />
            {otherDocs.map((doc) => (
              <IdRow key={doc.id} label={doc.type} value={doc.type === 'MSME Certificate' ? company.msmeNumber || '—' : undefined} file={doc.file} />
            ))}
            {company.msmeNumber && !otherDocs.some((d) => d.type === 'MSME Certificate') && <IdRow label="MSME UDYAM" value={company.msmeNumber} />}
          </div>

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
                {(gstins.length === 0 ? [{ idNumber: client.gstin }] : gstins).map((g, i) => (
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
        </div>
      </div>

      <ClientOnboardingSummary client={client} sectioned />
      <Commercials client={client} />
    </div>
  )
}
