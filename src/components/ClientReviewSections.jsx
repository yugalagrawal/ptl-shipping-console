import { useState } from 'react'
import Icon from './Icon.jsx'
import { ClientTile } from './clientList.jsx'
import { fmtDate } from './ClientOnboardingSummary.jsx'
import { TIER_BADGE } from '../data/pricing.js'
import { groupById } from '../data/groups.js'
import { clientCodeFor } from '../data/clients.js'
import { configOverrides } from '../data/clientConfigFields.js'

// The approver's review of a client in three compact cards, in onboarding order:
// Client (company, contact, GSTIN) → Billing & pricing → Documents & configuration.
// Empty fields are left out so there is less to scroll. Pricing and Configuration
// arrive as slots because Sales and Finance see them differently.
const Chip = ({ tone = 'slate', children }) => {
  const t = { slate: 'bg-slate-100 text-slate-500', amber: 'bg-amber-50 text-amber-700', orange: 'bg-brand-orange/10 text-brand-orange-dark', green: 'bg-emerald-50 text-emerald-700' }[tone]
  return <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${t}`}>{children}</span>
}

function Card({ icon, title, badge, children, flush }) {
  return (
    <section className="rounded-2xl bg-white shadow-soft ring-1 ring-slate-200/70">
      <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-50 text-brand-orange-dark">
          <Icon name={icon} className="h-3.5 w-3.5" />
        </span>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {badge}
      </div>
      <div className={flush ? '' : 'space-y-4 p-5'}>{children}</div>
    </section>
  )
}

const Sub = ({ children }) => <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{children}</div>

// Label over value; renders nothing when there is no value.
const F = ({ l, v, wide }) =>
  v ? (
    <div className={wide ? 'col-span-full' : ''}>
      <div className="text-[11px] text-slate-400">{l}</div>
      <div className="text-[13px] font-medium text-slate-800">{v}</div>
    </div>
  ) : null

const Grid = ({ children }) => <div className="grid grid-cols-2 gap-x-5 gap-y-3 lg:grid-cols-4">{children}</div>

const ViewLink = ({ file, label = 'View' }) =>
  file ? (
    <a href={URL.createObjectURL(file)} target="_blank" rel="noreferrer" className="text-xs font-medium text-brand-orange-dark hover:underline">
      {label}
    </a>
  ) : null

function DocChip({ label, file }) {
  return (
    <span className={`inline-flex items-center gap-2 rounded-lg px-2.5 py-1 text-xs ring-1 ${file ? 'bg-white text-slate-700 ring-slate-200' : 'bg-slate-50 text-slate-400 ring-slate-100'}`}>
      {label}
      {file ? <ViewLink file={file} /> : <span className="text-[10px]">not uploaded</span>}
    </span>
  )
}

export default function ClientReviewSections({ client, pricing, configuration, pricingOpen = false }) {
  // Some seeded rows only carry a partial snapshot (e.g. just contact emails) — treat those like "no details".
  const d = client.details?.company ? client.details : null
  const [showPricing, setShowPricing] = useState(pricingOpen)
  const code = clientCodeFor(client.id, (id) => groupById(id)?.name)
  const kycIncomplete = client.kycDocsCount < client.kycDocsTotal
  const changed = client.configValues ? configOverrides(client.configValues).length : null
  const co = d?.company ?? {}
  const ct = d?.contact ?? {}
  const b = d?.billing ?? {}
  const exemptions = [b.taxExemption && 'Tax', b.fuelSurchargeExemption && 'Fuel surcharge'].filter(Boolean)
  const billingDocs = (b.billingDocuments ?? []).flatMap((doc) => (doc.files ?? []).map((file, i) => ({ id: `${doc.id}-${i}`, type: doc.type, file })))
  const kycDocs = (d?.documents ?? []).map((doc) => ({ ...doc, file: doc.file ?? (doc.type === 'PAN Card' ? co.panDocument : null) }))

  return (
    <div className="space-y-3 bg-slate-50/50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-2xl bg-white px-5 py-3.5 shadow-soft ring-1 ring-slate-200/70">
        <div className="flex min-w-0 items-center gap-3">
          <ClientTile name={client.name} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight text-slate-900">{client.name}</h2>
              {client.tier && <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${TIER_BADGE[client.tier] ?? 'bg-slate-100 text-slate-600'}`}>{client.tier}</span>}
            </div>
            <div className="text-xs text-slate-400">
              <span className="font-medium tabular-nums text-slate-600">{code}</span>
              {client.city ? ` · ${client.city}, ${client.state}` : ''}
            </div>
          </div>
        </div>
        <div className="text-xs text-slate-400">
          Submitted by <span className="font-medium text-slate-600">{client.submittedBy}</span> · {client.submittedAt}
        </div>
      </div>

      {d ? (
        <>
          <Card
            icon="building"
            title="Client"
            badge={
              <>
                <Chip>{(d.identifications ?? []).length} GSTIN</Chip>
                <Chip tone={kycIncomplete ? 'amber' : 'green'}>KYC {client.kycDocsCount}/{client.kycDocsTotal}</Chip>
              </>
            }
          >
            <div>
              <Sub>Company</Sub>
              <Grid>
                <F l="Legal entity" v={co.legalName} />
                <F l="Trade name" v={co.tradeName} />
                <F l="Group" v={groupById(client.groupId)?.name ?? client.groupId} />
                <F l="Payment type" v={co.paymentType} />
                <F l="Type" v={[co.customerType, co.organisationType].filter(Boolean).join(' · ')} />
                {co.pan && (
                  <div>
                    <div className="text-[11px] text-slate-400">PAN</div>
                    <div className="flex items-center gap-2 text-[13px] font-medium text-slate-800">
                      {co.pan} <ViewLink file={co.panDocument} />
                    </div>
                  </div>
                )}
                <F l="SAC / HSN / TAN" v={[co.sacNumber, co.hsnNumber, co.tanNumber].filter(Boolean).join(' / ')} />
                <F l="MSME UDYAM" v={co.msmeNumber} />
                <F l="Registered address" wide v={[co.fullAddress, co.city, co.state, co.pincode, co.country].filter(Boolean).join(', ')} />
              </Grid>
            </div>
            <div className="border-t border-slate-100 pt-4">
              <Sub>Contact</Sub>
              <Grid>
                <F l="POC" v={[ct.pocName, ct.pocMobile && `${ct.phoneCode ?? ''} ${ct.pocMobile}`.trim()].filter(Boolean).join(' · ')} />
                <F l="POC email" v={ct.pocEmail} />
                <F l="Ops email" v={ct.opsEmail} />
                <F l="Finance email" v={ct.financeEmail} />
                <F l="Sales person" v={ct.salesPerson} />
              </Grid>
            </div>
            {(d.identifications ?? []).length > 0 && (
              <div className="border-t border-slate-100 pt-4">
                <Sub>GSTIN</Sub>
                <div className="overflow-x-auto rounded-xl ring-1 ring-slate-200">
                  <table className="w-full min-w-[520px] text-[13px]">
                    <tbody>
                      {(d.identifications ?? []).map((r) => (
                        <tr key={r.id} className="border-t border-slate-100 first:border-t-0">
                          <td className="whitespace-nowrap px-3 py-2 font-medium tabular-nums text-slate-800">{r.idNumber || '—'}</td>
                          <td className="px-3 py-2 text-slate-500">{[r.city, r.state, r.pincode].filter(Boolean).join(', ') || '—'}</td>
                          <td className="px-3 py-2 text-right"><ViewLink file={r.document} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
            {(kycDocs.length > 0 || billingDocs.length > 0) && (
              <div className="border-t border-slate-100 pt-4">
                <Sub>Documents</Sub>
                <div className="flex flex-wrap gap-2">
                  {kycDocs.map((doc) => <DocChip key={doc.id} label={doc.type} file={doc.file} />)}
                  {billingDocs.map((doc) => <DocChip key={doc.id} label={doc.type} file={doc.file} />)}
                </div>
              </div>
            )}
          </Card>

          <Card icon="invoice" title="Billing & pricing">
            <Grid>
              <F l="Contract" v={b.contractStart && b.contractEnd ? `${fmtDate(b.contractStart)} – ${fmtDate(b.contractEnd)}` : ''} />
              <F l="Billing period" v={b.billingPeriod} />
              <F l="Bill format" v={b.billPrintFormat} />
              <F l="Credit limit" v={b.creditLimit} />
              <F l="Monthly volume" v={b.expectedVolumeKg ? `${b.expectedVolumeKg} ${b.volumeUnit}` : ''} />
              <F l="Centralised payment" v={b.centralisedPayment ? [b.billingState, b.billingCity, b.billingBranch].filter(Boolean).join(' / ') : ''} />
              <F
                l="Security deposit"
                v={b.securityDeposit ? `₹${b.securityDepositAmount} · ${b.securityDepositPaid === 'Yes' ? 'paid' : 'not yet paid'}` : ''}
              />
              <F l="Exempt from" v={exemptions.join(', ')} />
              <F l="Copied rates from" v={b.copyRatesEnabled ? b.copyRatesFrom : ''} />
              <F l="CFT to Kg" v={(b.cftConversions ?? []).map((r) => `${r.type} ${r.conversion || '5.5'}`).join(' · ')} />
              <F l="Bank" wide v={[b.bankAccountName, b.bankAccountNumber, b.bankBranch, b.bankIfsc].filter(Boolean).join(' · ')} />
            </Grid>
            <div className="border-t border-slate-100 pt-3">
              <button type="button" onClick={() => setShowPricing((o) => !o)} className="flex w-full items-center justify-between text-left">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Pricing</span>
                <span className="flex items-center gap-1 text-xs font-medium text-brand-orange-dark">
                  {showPricing ? 'Hide' : 'Show'} pricing details
                  <Icon name="chevron" className={`h-3.5 w-3.5 transition-transform ${showPricing ? 'rotate-180' : ''}`} />
                </span>
              </button>
            </div>
          </Card>
        </>
      ) : (
        <>
          <p className="rounded-2xl bg-white px-5 py-3.5 text-sm text-slate-500 shadow-soft ring-1 ring-slate-200/70">
            No submitted details captured for this record — it was seeded directly, before this review flow existed.
          </p>
          <Card icon="invoice" title="Pricing">
            <button type="button" onClick={() => setShowPricing((o) => !o)} className="text-xs font-medium text-brand-orange-dark">
              {showPricing ? 'Hide' : 'Show'} pricing details
            </button>
          </Card>
        </>
      )}

      {showPricing && <div className="overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-slate-200/70">{pricing}</div>}

      <Card
        icon="settings"
        title="Configuration"
        flush
        badge={changed == null ? null : <Chip tone={changed ? 'orange' : 'slate'}>{changed ? `${changed} setting${changed === 1 ? '' : 's'} changed` : 'Default settings'}</Chip>}
      >
        {configuration}
      </Card>
    </div>
  )
}
