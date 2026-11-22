import { createContext, useContext, useState } from 'react'
import Icon from './Icon.jsx'
import { groupById } from '../data/groups.js'
import { clientCodeFor } from '../data/clients.js'

// When true (My Clients detail page) every section renders as a collapsible card;
// otherwise (Client Approvals) it keeps the original flat headings.
const SectionedCtx = createContext(false)
// Inside the Commercials card sections render as sub-headed blocks, not separate cards.
export const NestedCtx = createContext(false)

export function Section({ title, children, compact }) {
  const sectioned = useContext(SectionedCtx)
  const nested = useContext(NestedCtx)
  const [open, setOpen] = useState(true)
  if (nested) {
    return (
      <div className="border-t border-slate-100 pt-4 first:border-t-0 first:pt-0">
        <div className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{title}</div>
        {children}
      </div>
    )
  }
  if (!sectioned) {
    return (
      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">{title}</div>
        {children}
      </div>
    )
  }
  return (
    <div className="overflow-hidden rounded-2xl bg-white shadow-soft ring-1 ring-slate-200/70">
      <button type="button" onClick={() => setOpen((o) => !o)} className={`flex w-full items-center justify-between px-5 text-left ${compact ? 'py-2.5' : 'py-3.5'}`}>
        <span className={`${compact ? 'text-sm' : 'text-[15px]'} font-semibold text-slate-900`}>{title}</span>
        <Icon name="chevron" className={`h-4 w-4 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className={`border-t border-slate-100 ${compact ? 'px-5 py-3.5' : 'p-5'}`}>{children}</div>}
    </div>
  )
}

export function fmtDate(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function DetailField({ label, value }) {
  return (
    <div>
      <div className="text-xs font-medium text-slate-400">{label}</div>
      <div className="text-sm text-slate-700">{value || '—'}</div>
    </div>
  )
}

export function ReviewSection({ title, children, compact, cols = 'lg:grid-cols-3' }) {
  return (
    <Section title={title} compact={compact}>
      <div className={`grid gap-x-6 ${compact ? 'gap-y-3' : 'gap-y-4'} sm:grid-cols-2 ${cols}`}>{children}</div>
    </Section>
  )
}

// Documents were captured as raw File objects in the wizard (never uploaded
// anywhere real) — object-URL preview is the only "open it" a prototype can
// offer without a backend to fetch from.
export function DocumentLink({ label, file }) {
  if (!file) {
    return (
      <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
        <span className="text-slate-500">{label}</span>
        <span className="text-xs text-slate-400">Not uploaded</span>
      </div>
    )
  }
  return (
    <a
      href={URL.createObjectURL(file)}
      target="_blank"
      rel="noreferrer"
      className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm transition-colors hover:border-brand-orange/40"
    >
      <span className="text-slate-700">{label}</span>
      <span className="text-xs font-medium text-brand-orange-dark">View</span>
    </a>
  )
}

export function BillingBlocks({ d, sectioned }) {
  return (
    <>
      <ReviewSection title="Billing info">
        {!sectioned && (
          <DetailField
            label="Contract duration"
            value={d.billing.contractStart && d.billing.contractEnd ? `${fmtDate(d.billing.contractStart)} – ${fmtDate(d.billing.contractEnd)}` : ''}
          />
        )}
        <DetailField label="Contract execution date" value={fmtDate(d.billing.contractExecutionDate)} />
        <DetailField label="Billing period" value={d.billing.billingPeriod} />
        <DetailField label="Bill print format" value={d.billing.billPrintFormat} />
        <DetailField label="Maximum credit limit" value={d.billing.creditLimit} />
        <DetailField
          label="Monthly Vol. Commitment/Expectation"
          value={d.billing.expectedVolumeKg ? `${d.billing.expectedVolumeKg} ${d.billing.volumeUnit}` : ''}
        />
        <DetailField
          label="Centralised payment"
          value={d.billing.centralisedPayment ? `${d.billing.billingState} / ${d.billing.billingCity} / ${d.billing.billingBranch}` : 'No'}
        />
        <DetailField
          label="Security deposit"
          value={
            d.billing.securityDeposit
              ? `₹${d.billing.securityDepositAmount} · ${
                  d.billing.securityDepositPaid === 'Yes'
                    ? `Paid${d.billing.depositPaymentDate ? ` on ${fmtDate(d.billing.depositPaymentDate)}` : ''} (${d.billing.depositPaymentType}, ${d.billing.depositReferenceNo})`
                    : 'Not yet paid'
                }`
              : 'No'
          }
        />
        <DetailField label="Tax exemption" value={d.billing.taxExemption ? 'Yes' : 'No'} />
        <DetailField label="Fuel surcharge exemption" value={d.billing.fuelSurchargeExemption ? 'Yes' : 'No'} />
        <DetailField label="Copied rates from" value={d.billing.copyRatesEnabled ? d.billing.copyRatesFrom : 'No'} />
      </ReviewSection>

      {d.billing.cftConversions?.length > 0 && (
        <ReviewSection title="CFT to Kg conversion">
          {d.billing.cftConversions.map((r) => (
            <DetailField key={r.id ?? r.type} label={r.type} value={`1 CFT = ${r.conversion || '5.5'} Kg`} />
          ))}
        </ReviewSection>
      )}

      {(d.billing.bankAccountName || d.billing.bankAccountNumber || d.billing.bankBranch || d.billing.bankIfsc) && (
        <ReviewSection title="Client bank details">
          <DetailField label="Account name" value={d.billing.bankAccountName} />
          <DetailField label="Cash credit account number" value={d.billing.bankAccountNumber} />
          <DetailField label="Bank branch" value={d.billing.bankBranch} />
          <DetailField label="IFSC code" value={d.billing.bankIfsc} />
        </ReviewSection>
      )}

      {d.billing.billingDocuments?.some((doc) => doc.files?.length) && (
        <Section title="Billing documents">
          <div className="grid gap-2 sm:grid-cols-2">
            {d.billing.billingDocuments.flatMap((doc) =>
              (doc.files ?? []).map((file, i) => <DocumentLink key={`${doc.id}-${i}`} label={doc.type} file={file} />),
            )}
          </div>
        </Section>
      )}
    </>
  )
}

// Read-only rendering of everything a client captured during onboarding
// (Company/Contact/Billing/Identification/KYC) — shared by Client Approvals'
// Sales Admin review panel and the full My Clients detail page, since both
// need to show the exact same wizard snapshot (`client.details`). Clients
// seeded directly (never submitted through the wizard) have no `details`,
// so this falls back to a plain note instead of rendering empty sections.
export default function ClientOnboardingSummary({ client, sectioned = false, children }) {
  const d = client.details

  if (!d) {
    return (
      <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
        No submitted details captured for this record — it was seeded directly, before this review flow existed.
      </p>
    )
  }

  const billingBlocks = <BillingBlocks d={d} sectioned={sectioned} />

  return (
    <SectionedCtx.Provider value={sectioned}>
    <div className={sectioned ? 'space-y-4' : 'space-y-5'}>
      {sectioned ? (
        // My Clients detail: only what the summary card above doesn't already show.
        <ReviewSection title="Company details" compact cols="lg:grid-cols-5">
          <DetailField label="Legal entity name" value={d.company.legalName} />
          {d.company.tradeName && d.company.tradeName !== client.name && <DetailField label="Trade name" value={d.company.tradeName} />}
          <DetailField label="Customer group" value={groupById(client.groupId)?.name ?? client.groupId} />
          <DetailField label="Customer type" value={d.company.customerType} />
          <DetailField label="Organisation type" value={d.company.organisationType} />
          <DetailField label="Customer payment type" value={d.company.paymentType} />
          {d.company.sacNumber && <DetailField label="SAC number" value={d.company.sacNumber} />}
          {d.company.hsnNumber && <DetailField label="HSN number" value={d.company.hsnNumber} />}
          {d.company.tanNumber && <DetailField label="TAN number" value={d.company.tanNumber} />}
          <div className="col-span-full">
            <DetailField
              label="Registered address"
              value={[d.company.fullAddress, d.company.city, d.company.state, d.company.pincode, d.company.country].filter(Boolean).join(', ')}
            />
          </div>
        </ReviewSection>
      ) : (
      <ReviewSection title="Company details">
        <DetailField label="Legal entity name" value={d.company.legalName} />
        <DetailField label="Trade name" value={d.company.tradeName} />
        <DetailField label="Customer group" value={groupById(client.groupId)?.name ?? client.groupId} />
        <DetailField label="Customer type" value={d.company.customerType} />
        {!sectioned && <DetailField label="PAN card number" value={d.company.pan} />}
        <DetailField label="Customer payment type" value={d.company.paymentType} />
        <DetailField label="Registered address" value={[d.company.fullAddress, d.company.city, d.company.state, d.company.pincode].filter(Boolean).join(', ')} />
        {d.company.sacNumber && <DetailField label="SAC number" value={d.company.sacNumber} />}
        {d.company.hsnNumber && <DetailField label="HSN number" value={d.company.hsnNumber} />}
        {d.company.tanNumber && <DetailField label="TAN number" value={d.company.tanNumber} />}
        {!sectioned && d.company.msmeNumber && <DetailField label="MSME UDYAM number" value={d.company.msmeNumber} />}
        <div className="col-span-full flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-slate-100 pt-3 text-xs text-slate-400">
          {!sectioned && <span>Customer code <span className="font-medium text-slate-500">{d.company.customerCode || clientCodeFor(client.id, (id) => groupById(id)?.name)}</span></span>}
          <span>Organisation type <span className="font-medium text-slate-500">{d.company.organisationType || '—'}</span></span>
          <span>Country <span className="font-medium text-slate-500">{d.company.country || '—'}</span></span>
        </div>
      </ReviewSection>
      )}

      {!sectioned && (
      <ReviewSection title="Contact information">
        <DetailField label="Client POC name" value={d.contact.pocName} />
        <DetailField label="POC mobile" value={d.contact.pocMobile ? `${d.contact.phoneCode} ${d.contact.pocMobile}` : ''} />
        <DetailField label="POC email" value={d.contact.pocEmail} />
        <DetailField label="Ops email" value={d.contact.opsEmail} />
        <DetailField label="Finance email" value={d.contact.financeEmail} />
        <DetailField label="Sales person" value={d.contact.salesPerson} />
      </ReviewSection>
      )}

      {/* On My Clients the GSTIN rows live in the Client Identity card at the top. */}
      {!sectioned && (
      <Section title="GSTIN info">
        <div className="space-y-3">
          {d.identifications.length === 0 && <p className="text-sm text-slate-500">No GSTIN — client onboarded without one.</p>}
          {d.identifications.map((row) => (
            <div key={row.id} className="rounded-xl border border-slate-200 p-3">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {!sectioned && <DetailField label="Type" value={row.idType || 'GSTIN'} />}
                {!sectioned && <DetailField label="Number" value={row.idNumber} />}
                <DetailField label="State" value={row.state} />
                <DetailField label="City" value={row.city} />
                <DetailField label="Pincode" value={row.pincode} />
                <DetailField label="Country" value={row.country} />
                <DetailField label="Address" value={row.address} />
              </div>
              {!sectioned && (
                <div className="mt-2">
                  <DocumentLink label={`${row.idType || 'GSTIN'} document`} file={row.document} />
                </div>
              )}
            </div>
          ))}
          {!sectioned && <DocumentLink label="PAN card document" file={d.company.panDocument} />}
        </div>
      </Section>
      )}

      {/* On My Clients the Commercials card is rendered by the detail page itself. */}
      {sectioned ? null : (
        <>
          {billingBlocks}
          {children}
      <Section title={`KYC documents (${client.kycDocsCount}/${client.kycDocsTotal} uploaded)`}>
        <div className="grid gap-2 sm:grid-cols-2">
          {d.documents.map((doc) => (
            <DocumentLink key={doc.id} label={doc.type} file={doc.file ?? (doc.type === 'PAN Card' ? d.company.panDocument : null)} />
          ))}
        </div>
      </Section>
        </>
      )}
    </div>
    </SectionedCtx.Provider>
  )
}
