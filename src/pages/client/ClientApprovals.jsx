import { useEffect, useState } from 'react'
import BackButton from '../../components/BackButton.jsx'
import Icon from '../../components/Icon.jsx'
import ClientPricingPanel, { MailPreviewCard, recipientEmails } from '../../components/ClientPricingPanel.jsx'
import { PRICING_CHANGES, PRICING_CHANGE_STAGE, PRICING_CHANGE_LABEL, PRICING_CHANGE_BADGE, approvePricingAtSales, approvePricingAtFinance, rejectPricingChange } from '../../data/pricingChanges.js'
import { ModeTags } from '../../components/ModeSelect.jsx'
import ClientReviewSections from '../../components/ClientReviewSections.jsx'
import { RATE_CARDS } from '../../data/standardRateCards.js'
import { PAGE_SIZE, hoursAgo, sortRows, ClientTile, SearchBox, SortMenu, Pager, Empty } from '../../components/clientList.jsx'
import {
  PENDING_CLIENTS_SEED,
  APPROVAL_STAGE,
  APPROVAL_STAGE_LABEL,
  APPROVAL_STAGE_BADGE,
  approveOnboarding,
  sendPricingToFinance,
  requestCorrection,
  activateClient,
  ACTIVE_CLIENTS_SEED,
} from '../../data/clients.js'
import { ConfigTabBody } from './ClientConfiguration.jsx'
import { CLIENT_CONFIG_TABS, defaultClientConfigValues, configOverrides } from '../../data/clientConfigFields.js'
import { ACTIVATIONS_SEED, ACTIVATION_STATUS } from '../../data/activations.js'
import { useAuth } from '../../context/AuthContext.jsx'
import EditRequestChanges from '../../components/EditRequestChanges.jsx'
import { EDIT_REQUESTS, EDIT_STAGE, EDIT_STAGE_LABEL, EDIT_STAGE_BADGE, approveEditAtSales, approveEditAtFinance, rejectEditRequest } from '../../data/clientEditRequests.js'
import { CONFIG_CHANGES, CONFIG_CHANGE_STATUS, CONFIG_CHANGE_LABEL, CONFIG_CHANGE_BADGE, approveConfigChange, rejectConfigChange } from '../../data/configChanges.js'

// Sales Admin's decision on a client, below the review cards. Two independent
// sign-offs in sequence: first the onboarding details, then the pricing (which is
// what sends the client on to Finance Admin). Anyone else just sees that it's
// still waiting on Sales Admin.
function SalesReviewPanel({ client, canApprove, onApproveOnboarding, onApprovePricing, onRequestCorrection }) {
  const [correctionOpen, setCorrectionOpen] = useState(false)
  const [confirm, setConfirm] = useState(null) // 'onboarding' | 'pricing'
  const [comment, setComment] = useState('')
  const stepTwo = Boolean(client.onboardingApproved)
  const btnMain = 'rounded-xl bg-brand-orange px-4 py-2.5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-orange-dark'
  const btnGhost = 'rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50'

  const dot = (state) =>
    state === 'done' ? 'bg-emerald-500 text-white' : state === 'now' ? 'bg-brand-orange text-white' : 'bg-slate-200 text-slate-400'
  const stepper = (
    <div className="flex items-center gap-2 text-xs font-medium">
      <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${dot(stepTwo ? 'done' : 'now')}`}>{stepTwo ? '✓' : '1'}</span>
      <span className={stepTwo ? 'text-emerald-700' : 'text-slate-800'}>Onboarding details</span>
      <span className="h-px w-6 bg-slate-200" />
      <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] ${dot(stepTwo ? 'now' : 'todo')}`}>2</span>
      <span className={stepTwo ? 'text-slate-800' : 'text-slate-400'}>Pricing → Finance</span>
    </div>
  )

  return (
    <div className="space-y-4 border-t border-slate-100 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Your decision</div>
        {canApprove && stepper}
      </div>

      {!canApprove ? (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">Awaiting Sales Admin review.</p>
      ) : correctionOpen ? (
        <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/50 p-4">
          <label className="block text-xs font-medium text-slate-500">What needs to be corrected?</label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            placeholder="e.g. PAN on the GSTIN doesn't match Company Info — please re-check."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => { setCorrectionOpen(false); setComment('') }} className="rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-white">
              Cancel
            </button>
            <button
              type="button"
              disabled={!comment.trim()}
              onClick={() => comment.trim() && onRequestCorrection(comment.trim())}
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-rose-700 disabled:opacity-40"
            >
              Send back to Sales Executive
            </button>
          </div>
        </div>
      ) : confirm ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
          <p className="text-sm text-slate-600">
            {confirm === 'onboarding' ? 'Approve these onboarding details? You will review pricing next.' : 'Send these rate cards to Finance Admin for approval?'}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setConfirm(null)} className="rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-white">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => { confirm === 'onboarding' ? onApproveOnboarding() : onApprovePricing(); setConfirm(null) }}
              className="rounded-lg bg-brand-orange px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-brand-orange-dark"
            >
              {confirm === 'onboarding' ? 'Yes, approve onboarding' : 'Yes, send to Finance'}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            {stepTwo ? (
              <>
                <span className="font-medium text-emerald-700">Onboarding details approved.</span> Next, check the pricing under <span className="font-medium">Billing &amp; pricing</span> above, then send it to Finance Admin.
              </>
            ) : (
              'Check the client details above, then approve them or send the client back for correction.'
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setConfirm(stepTwo ? 'pricing' : 'onboarding')} className={btnMain}>
              {stepTwo ? 'Approve pricing details' : 'Approve onboarding details'}
            </button>
            <button type="button" onClick={() => setCorrectionOpen(true)} className={btnGhost}>
              Request correction
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

// The client's configuration for approvers — the same read-only Client Configuration
// tabs and cards the executive worked in, so anything added there shows up here
// automatically. Settings moved off the default are marked.
function ConfigReadOnly({ client }) {
  const changes = client.configValues ? configOverrides(client.configValues) : []
  const diff = Object.fromEntries(changes.map((d) => [d.id === 'docket-series-ranges' ? 'docket-series' : d.id, d.from]))
  const hasChange = (t) => t.cards.some((card) => (card.fieldIds ?? []).some((id) => id in diff))
  const [tabId, setTabId] = useState(() => (CLIENT_CONFIG_TABS.find(hasChange) ?? CLIENT_CONFIG_TABS[0]).id)
  if (!client.configValues) return <p className="px-5 py-4 text-sm text-slate-500">No configuration was captured for this record.</p>
  const tab = CLIENT_CONFIG_TABS.find((t) => t.id === tabId) ?? CLIENT_CONFIG_TABS[0]
  return (
    <>
      <div className="flex gap-6 overflow-x-auto px-5">
        {CLIENT_CONFIG_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTabId(t.id)}
            className={`-mb-px flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 py-2.5 text-sm font-medium transition-colors ${t.id === tab.id ? 'border-brand-orange text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
          >
            {t.label}
            {hasChange(t) && <span className="h-1.5 w-1.5 rounded-full bg-brand-orange" title="Has changed settings" />}
          </button>
        ))}
      </div>
      <div className="border-t border-slate-100 bg-slate-50/60 p-4">
        <ConfigTabBody tab={tab} client={client} values={{ ...defaultClientConfigValues(), ...client.configValues }} onChange={() => {}} readOnly canEdit={false} diff={diff} diffKind="default" />
      </div>
    </>
  )
}

// Finance Admin's decision — same "Your decision" block as Sales, one step: approving
// the pricing activates the client and mails the approved rates to it.
function FinanceDecision({ client, onApprove, onRequestCorrection }) {
  const [correctionOpen, setCorrectionOpen] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [comment, setComment] = useState('')
  const [showMail, setShowMail] = useState(false)
  const [checked, setChecked] = useState(() => Object.fromEntries(recipientEmails(client).map((e) => [e, true])))
  const mails = Object.keys(checked).filter((e) => checked[e]).length
  const btnMain = 'rounded-xl bg-brand-orange px-4 py-2.5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-orange-dark'
  const btnGhost = 'rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50'

  return (
    <div className="space-y-4 border-t border-slate-100 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Your decision</div>
        <div className="flex items-center gap-2 text-xs font-medium">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-orange text-[10px] text-white">1</span>
          <span className="text-slate-800">Pricing → Active</span>
        </div>
      </div>

      {correctionOpen ? (
        <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/50 p-4">
          <label className="block text-xs font-medium text-slate-500">What needs to change?</label>
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={3}
            placeholder="e.g. FSC should be 4%, not 5% — please re-check with the client."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => { setCorrectionOpen(false); setComment('') }} className="rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-white">
              Cancel
            </button>
            <button type="button" disabled={!comment.trim()} onClick={() => comment.trim() && onRequestCorrection(comment.trim())} className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-rose-700 disabled:opacity-40">
              Send back to Sales Executive
            </button>
          </div>
        </div>
      ) : confirmOpen ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
          <p className="text-sm text-slate-600">This will be mailed to the client — are you sure you want to activate?</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setConfirmOpen(false)} className="rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-white">
              Cancel
            </button>
            <button type="button" onClick={onApprove} className="rounded-lg bg-brand-orange px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-brand-orange-dark">
              Yes, activate client
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">Check the pricing and configuration above. Approving activates the client and mails the approved rates to it.</p>
          <div>
            <button type="button" onClick={() => setShowMail((o) => !o)} className="flex items-center gap-1 text-xs font-medium text-brand-orange-dark">
              {showMail ? 'Hide' : 'Preview'} the email to the client · {mails} recipient{mails === 1 ? '' : 's'}
              <Icon name="chevron" className={`h-3.5 w-3.5 transition-transform ${showMail ? 'rotate-180' : ''}`} />
            </button>
            {showMail && (
              <div className="mt-3">
                <MailPreviewCard client={client} checkedEmails={checked} onToggleEmail={(e) => setChecked((p) => ({ ...p, [e]: !p[e] }))} />
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setConfirmOpen(true)} className={btnMain}>Approve pricing &amp; activate</button>
            <button type="button" onClick={() => setCorrectionOpen(true)} className={btnGhost}>Request correction</button>
          </div>
        </div>
      )}
    </div>
  )
}

// Tells the viewer what their own approval does, with the three stages
// highlighted where they act. Role-aware: Sales stage, Finance stage, or both.
const FLOW_STEPS = ['Sales review', 'Finance review', 'Active']

function RoleNote({ canSales, canFinance }) {
  if (!canSales && !canFinance) return null
  const text =
    canSales && canFinance
      ? 'You review both — approval activates the client.'
      : canSales
        ? 'Your approval sends it to Finance.'
        : 'Your approval activates the client.'
  const mine = [canSales, canFinance, false]
  return (
    <div className="hidden h-11 flex-col justify-center rounded-xl bg-white px-3.5 shadow-soft ring-1 ring-slate-200/70 md:flex">
      <p className="whitespace-nowrap text-[11px] font-medium leading-tight text-slate-700">{text}</p>
      <div className="mt-1 flex items-center gap-0.5">
        {FLOW_STEPS.map((step, i) => {
          const isActive = i === 2 && canFinance
          return (
            <span key={step} className="flex items-center gap-1">
              <span
                className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[9px] font-medium ${
                  mine[i]
                    ? 'bg-brand-orange/10 text-brand-orange-dark ring-1 ring-brand-orange/30'
                    : isActive
                      ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                      : 'bg-slate-100 text-slate-400'
                }`}
              >
                {step}
              </span>
              {i < FLOW_STEPS.length - 1 && <Icon name="chevron" className="h-3 w-3 -rotate-90 text-slate-300" />}
            </span>
          )
        })}
      </div>
    </div>
  )
}


// "Configuration Change Requested" — a later edit to an active client's
// configuration, listed with the other approvals. Sales Admin approves; the live
// values only change on approval.
function ConfigChangeRow({ c, canApprove, userName, open, onToggle, onDecided }) {
  const [correcting, setCorrecting] = useState(false)
  const [comment, setComment] = useState('')
  // The same read-only Client Configuration the executive edited, with the requested changes highlighted.
  const diff = Object.fromEntries(c.changes.map((d) => [d.id === 'docket-series-ranges' ? 'docket-series' : d.id, d.from]))
  const changedIds = new Set(Object.keys(diff))
  const firstChanged = CLIENT_CONFIG_TABS.find((t) => t.cards.some((card) => (card.fieldIds ?? []).some((id) => changedIds.has(id))))
  const [cfgTab, setCfgTab] = useState(firstChanged?.id ?? CLIENT_CONFIG_TABS[0].id)
  const tab = CLIENT_CONFIG_TABS.find((t) => t.id === cfgTab) ?? CLIENT_CONFIG_TABS[0]
  const client = ACTIVE_CLIENTS_SEED.find((x) => x.id === c.clientId) ?? { id: c.clientId, name: c.clientName, status: 'active' }
  const pending = c.status === CONFIG_CHANGE_STATUS.PENDING
  return (
    <div className={open ? 'bg-slate-50/40' : ''}>
      <button type="button" onClick={() => { onToggle(); setCorrecting(false); setComment('') }} className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/70">
        <ClientTile name={c.clientName} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-slate-900">{c.clientName}</div>
          <div className="mt-0.5 text-xs text-slate-400">
            {c.changes.length} setting{c.changes.length === 1 ? '' : 's'} changed · by {c.raisedBy} · {c.raisedAt}
          </div>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${CONFIG_CHANGE_BADGE[c.status]}`}>{CONFIG_CHANGE_LABEL[c.status]}</span>
        <Icon name="chevron" className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : '-rotate-90'}`} />
      </button>
      {open && (
        <div className="space-y-4 border-t border-slate-100 p-5">
          <div className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
            <div className="flex gap-6 overflow-x-auto border-b border-slate-100 px-5">
              {CLIENT_CONFIG_TABS.map((t) => {
                const has = t.cards.some((card) => (card.fieldIds ?? []).some((id) => changedIds.has(id)))
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setCfgTab(t.id)}
                    className={`-mb-px flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 py-2.5 text-sm font-medium transition-colors ${t.id === tab.id ? 'border-brand-orange text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
                  >
                    {t.label}
                    {has && <span className="h-1.5 w-1.5 rounded-full bg-violet-500" title="Has a requested change" />}
                  </button>
                )
              })}
            </div>
            <div className="bg-slate-50/60 p-4">
              <ConfigTabBody tab={tab} client={client} values={c.to} onChange={() => {}} readOnly canEdit={false} diff={diff} />
            </div>
          </div>
          {!pending && c.comment && (
            <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100">
              <span className="font-semibold">Sales Admin:</span> {c.comment}
            </div>
          )}
          {pending && canApprove ? (
            correcting ? (
              <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/50 p-4">
                <label className="block text-xs font-medium text-slate-500">What needs to be corrected?</label>
                <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} placeholder="e.g. Keep Carrier's Risk until the contract is renewed." className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40" />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => { setCorrecting(false); setComment('') }} className="rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-white">Cancel</button>
                  <button type="button" disabled={!comment.trim()} onClick={() => { rejectConfigChange(c.id, comment.trim(), userName); onDecided() }} className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-rose-700 disabled:opacity-40">
                    Send back to Sales Executive
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => { approveConfigChange(c.id, userName); onDecided() }} className="rounded-xl bg-brand-orange px-4 py-2.5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-orange-dark">
                  Approve change
                </button>
                <button type="button" onClick={() => setCorrecting(true)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50">
                  Request correction
                </button>
              </div>
            )
          ) : pending ? (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">Awaiting Sales Admin review — the live configuration stays as it is until then.</p>
          ) : null}
        </div>
      )}
    </div>
  )
}

// A new pricing for an active client — Sales Admin approves first, then Finance Admin;
// it joins the client only after the second approval.
const SOURCE_LABEL = { 'rate-card': 'Standard rate card', 'standard-regions': 'Standard regions', template: 'Saved template', scratch: 'From scratch' }
function PricingChangeRow({ c, canSales, canFinance, open, onToggle, onDecided }) {
  const [correcting, setCorrecting] = useState(false)
  const [comment, setComment] = useState('')
  const p = c.pricing
  const stageSales = c.stage === PRICING_CHANGE_STAGE.SALES
  const stageFinance = c.stage === PRICING_CHANGE_STAGE.FINANCE
  const canAct = (stageSales && canSales) || (stageFinance && canFinance)
  const open_ = stageSales || stageFinance
  const f = (l, v) => v ? <div><div className="text-[11px] text-slate-400">{l}</div><div className="text-[13px] font-medium text-slate-800">{v}</div></div> : null
  return (
    <div className={open ? 'bg-slate-50/40' : ''}>
      <button type="button" onClick={() => { onToggle(); setCorrecting(false); setComment('') }} className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/70">
        <ClientTile name={c.clientName} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-slate-900">{c.clientName}</div>
          <div className="mt-0.5 text-xs text-slate-400">New rate card “{p.name}” · {p.modes.join(', ')} · by {c.raisedBy} · {c.raisedAt}</div>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${PRICING_CHANGE_BADGE[c.stage]}`}>{PRICING_CHANGE_LABEL[c.stage]}</span>
        <Icon name="chevron" className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : '-rotate-90'}`} />
      </button>
      {open && (
        <div className="space-y-4 border-t border-slate-100 p-5">
          <div className="rounded-2xl bg-white p-5 shadow-soft ring-1 ring-slate-200/70">
            <div className="grid grid-cols-2 gap-x-5 gap-y-3 lg:grid-cols-4">
              {f('Pricing name', p.name)}
              <div><div className="text-[11px] text-slate-400">Modes</div><ModeTags modes={p.modes} /></div>
              {f('Source', SOURCE_LABEL[p.source] ?? p.source)}
              {f('Rate card', p.cardCode ? `${RATE_CARDS.find((x) => x.code === p.cardCode)?.name ?? p.cardCode} (${p.cardCode})` : '')}
              {f('Discount', p.discount ? `${p.discount}%` : '')}
              {f('Intra-city', p.intraRate != null ? `₹${p.intraRate}/kg${Object.keys(p.intraByRegion ?? {}).length ? ` · ${Object.keys(p.intraByRegion).length} regions differ` : ''}` : 'Uses the grid')}
              {f('Regions', `${p.regionNames.length}`)}
            </div>
            <div className="mt-4 max-h-64 overflow-auto rounded-xl ring-1 ring-slate-200">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="sticky top-0 bg-slate-50">
                    <th className="px-3 py-2 text-left text-[10px] font-medium uppercase tracking-wide text-slate-400">From ↓ To →</th>
                    {p.regionNames.map((n) => <th key={n} className="whitespace-nowrap px-2 py-2 text-center text-[10px] font-semibold text-slate-500">{n}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {p.regionNames.map((o, i) => (
                    <tr key={o} className="border-t border-slate-100">
                      <th className="whitespace-nowrap bg-slate-50 px-3 py-1.5 text-left font-semibold text-slate-700">{o}</th>
                      {p.regionNames.map((d, j) => <td key={d} className="px-2 py-1.5 text-center tabular-nums text-slate-700">{p.grid[i]?.[j] ?? '—'}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          {c.stage === PRICING_CHANGE_STAGE.REJECTED && c.comment && (
            <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100"><span className="font-semibold">Reviewer:</span> {c.comment}</div>
          )}
          {open_ && canAct ? (
            correcting ? (
              <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/50 p-4">
                <label className="block text-xs font-medium text-slate-500">What needs to change?</label>
                <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} placeholder="e.g. Discount is above what we agreed — please re-check." className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40" />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => { setCorrecting(false); setComment('') }} className="rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-white">Cancel</button>
                  <button type="button" disabled={!comment.trim()} onClick={() => { rejectPricingChange(c.id, comment.trim()); onDecided() }} className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-rose-700 disabled:opacity-40">
                    Send back to Sales Executive
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => { stageSales ? approvePricingAtSales(c.id) : approvePricingAtFinance(c.id); onDecided() }} className="rounded-xl bg-brand-orange px-4 py-2.5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-orange-dark">
                  {stageSales ? 'Approve & send to Finance' : 'Approve & add rate card'}
                </button>
                <button type="button" onClick={() => setCorrecting(true)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50">Request correction</button>
              </div>
            )
          ) : open_ ? (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">Awaiting {stageSales ? 'Sales Admin' : 'Finance Admin'} review — the rate card joins the client only after both approve.</p>
          ) : null}
        </div>
      )}
    </div>
  )
}

// A Update Client Request — any change to an approved client's onboarding record.
// Sales Admin first (unless a Sales Admin raised it), then Finance Admin; applied only after the last approval.
function EditRequestRow({ c, canSales, canFinance, open, onToggle, onDecided }) {
  const [correcting, setCorrecting] = useState(false)
  const [comment, setComment] = useState('')
  const stageSales = c.stage === EDIT_STAGE.SALES
  const stageFinance = c.stage === EDIT_STAGE.FINANCE
  const active = stageSales || stageFinance
  const canAct = (stageSales && canSales) || (stageFinance && canFinance)
  return (
    <div className={open ? 'bg-slate-50/40' : ''}>
      <button type="button" onClick={() => { onToggle(); setCorrecting(false); setComment('') }} className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/70">
        <ClientTile name={c.clientName} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-slate-900">{c.clientName}</div>
          <div className="mt-0.5 text-xs text-slate-400">{c.changes.length} change{c.changes.length === 1 ? '' : 's'} requested · by {c.raisedBy}{c.fromAdmin ? ' (Sales Admin)' : ''} · {c.raisedAt}</div>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${EDIT_STAGE_BADGE[c.stage]}`}>{EDIT_STAGE_LABEL[c.stage]}</span>
        <Icon name="chevron" className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : '-rotate-90'}`} />
      </button>
      {open && (
        <div className="space-y-4 border-t border-slate-100 p-5">
          <p className="text-sm text-slate-600"><span className="font-medium text-slate-800">Reason:</span> {c.reason}</p>
          <EditRequestChanges changes={c.changes} />
          {c.stage === EDIT_STAGE.REJECTED && c.comment && (
            <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100"><span className="font-semibold">Reviewer:</span> {c.comment}</div>
          )}
          {active && canAct ? (
            correcting ? (
              <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/50 p-4">
                <label className="block text-xs font-medium text-slate-500">What needs to change?</label>
                <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} placeholder="e.g. Please attach the signed addendum." className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40" />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => { setCorrecting(false); setComment('') }} className="rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-white">Cancel</button>
                  <button type="button" disabled={!comment.trim()} onClick={() => { rejectEditRequest(c.id, comment.trim()); onDecided() }} className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-rose-700 disabled:opacity-40">Send back to requester</button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => { if (stageSales) approveEditAtSales(c.id); else approveEditAtFinance(c.id); onDecided() }} className="rounded-xl bg-brand-orange px-4 py-2.5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-orange-dark">
                  {stageSales ? 'Approve & send to Finance' : 'Approve & apply changes'}
                </button>
                <button type="button" onClick={() => setCorrecting(true)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50">Request correction</button>
              </div>
            )
          ) : active ? (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">Awaiting {stageSales ? 'Sales Admin' : 'Finance Admin'} review — the client record stays as it is until then.</p>
          ) : null}
        </div>
      )}
    </div>
  )
}

export default function ClientApprovals() {
  const { hasFunction, user } = useAuth()
  const canApproveConfig = hasFunction('client-configuration.approve')
  const canApproveSales = hasFunction('client-approvals.manage-onboarding')
  const canApproveFinance = hasFunction('client-approvals.manage')

  const [pending, setPending] = useState(PENDING_CLIENTS_SEED)
  const [expandedId, setExpandedId] = useState(null)
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('mine')
  const [sortMode, setSortMode] = useState('recent')
  // Prototype-only: 1/2/3 force the role note to show each case (Sales only,
  // Finance only, both) so the copy can be reviewed without switching users.
  const [demoCase, setDemoCase] = useState(null)
  const [page, setPage] = useState(1)
  useEffect(() => setPage(1), [tab, query, sortMode])

  // "Your Pending Approvals" is whichever stage(s) this viewer can actually
  // act on — Sales Admin sees sales_review, Finance Admin sees finance_review,
  // Super Admin (both permissions) sees both. "Approval Status" is everything
  // else this viewer has already touched and can still meaningfully track.
  const myStages = [
    ...(canApproveSales ? [APPROVAL_STAGE.SALES_REVIEW] : []),
    ...(canApproveFinance ? [APPROVAL_STAGE.FINANCE_REVIEW] : []),
  ]
  const myRows = pending.filter((c) => myStages.includes(c.approvalStage))
  // A Finance-only viewer has never seen a client still stuck at Sales
  // Admin's stage, so unlike Sales Admin (whose "Approval Status" showing
  // Finance-stage clients makes sense — those passed through them), showing
  // Sales-stage clients here wouldn't. What Finance Admin actually still
  // wants to track is any correction THEY personally sent back — it's out
  // of the pending queue while Sales Executive fixes it, but it's still
  // theirs to keep an eye on (see raisedAtStage in data/activations.js).
  const financeOnly = canApproveFinance && !canApproveSales
  const otherRows = financeOnly ? [] : pending.filter((c) => !myStages.includes(c.approvalStage))
  const myOpenCorrections = canApproveFinance
    ? ACTIVATIONS_SEED.filter((a) => a.status === ACTIVATION_STATUS.CORRECTION_REQUESTED && a.raisedAtStage === APPROVAL_STAGE.FINANCE_REVIEW)
    : []
  // Configuration change requests sit in the same lists: Sales Admin's pending ones under "Your Pending Approvals", everything else under "Approval Status".
  const [, bump] = useState(0)
  const cfgPending = CONFIG_CHANGES.filter((c) => c.status === CONFIG_CHANGE_STATUS.PENDING)
  const cfgDecided = CONFIG_CHANGES.filter((c) => c.status === CONFIG_CHANGE_STATUS.APPROVED || c.status === CONFIG_CHANGE_STATUS.REJECTED)
  const myConfig = canApproveConfig ? cfgPending : []
  const otherConfig = canApproveConfig ? cfgDecided : [...cfgPending, ...cfgDecided]
  const pcMine = PRICING_CHANGES.filter((c) => (c.stage === PRICING_CHANGE_STAGE.SALES && canApproveSales) || (c.stage === PRICING_CHANGE_STAGE.FINANCE && canApproveFinance))
  const pcOther = PRICING_CHANGES.filter((c) => c.stage !== PRICING_CHANGE_STAGE.WITHDRAWN && !pcMine.includes(c))
  const erMine = EDIT_REQUESTS.filter((c) => (c.stage === EDIT_STAGE.SALES && canApproveSales) || (c.stage === EDIT_STAGE.FINANCE && canApproveFinance))
  const erOther = EDIT_REQUESTS.filter((c) => c.stage !== EDIT_STAGE.WITHDRAWN && !erMine.includes(c))
  const rows = tab === 'mine' ? myRows : otherRows
  const filteredPending = rows.filter((c) => c.name.toLowerCase().includes(query.trim().toLowerCase()))
  const filteredCorrections =
    tab === 'status' ? myOpenCorrections.filter((a) => a.name.toLowerCase().includes(query.trim().toLowerCase())) : []
  const cfgShown = (tab === 'mine' ? myConfig : otherConfig).filter((c) => c.clientName.toLowerCase().includes(query.trim().toLowerCase()))
  const pcShown = (tab === 'mine' ? pcMine : pcOther).filter((c) => c.clientName.toLowerCase().includes(query.trim().toLowerCase()))
  const erShown = (tab === 'mine' ? erMine : erOther).filter((c) => c.clientName.toLowerCase().includes(query.trim().toLowerCase()))
  const statusCount = otherRows.length + myOpenCorrections.length + otherConfig.length + pcOther.length + erOther.length
  const totalRowCount = (tab === 'mine' ? rows.length + myConfig.length + pcMine.length + erMine.length : rows.length + myOpenCorrections.length + otherConfig.length + pcOther.length + erOther.length)
  const pendingItems = filteredPending.map((c) => ({ kind: 'pending', key: c.id, name: c.name, age: hoursAgo(c.submittedAt), client: c }))
  const correctionItems = filteredCorrections.map((a) => ({ kind: 'correction', key: a.id, name: a.name, age: hoursAgo(a.createdAt), a }))
  const configItems = cfgShown.map((c) => ({ kind: 'config', key: c.id, name: c.clientName, age: hoursAgo(c.raisedAt), c }))
  const pricingItems = pcShown.map((c) => ({ kind: 'pricing', key: c.id, name: c.clientName, age: hoursAgo(c.raisedAt), c }))
  const editItems = erShown.map((c) => ({ kind: 'edit', key: c.id, name: c.clientName, age: hoursAgo(c.raisedAt), c }))
  const items = sortRows([...correctionItems, ...pendingItems, ...configItems, ...pricingItems, ...editItems], sortMode, (i) => i.age)
  const pageItems = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function approveOnboardingDetails(client) {
    approveOnboarding(client.id)
    setPending((rows) => rows.map((r) => (r.id === client.id ? { ...r, onboardingApproved: true } : r)))
  }

  function approvePricingDetails(client) {
    sendPricingToFinance(client.id)
    setPending((rows) => rows.map((r) => (r.id === client.id ? { ...r, approvalStage: APPROVAL_STAGE.FINANCE_REVIEW } : r)))
  }

  function sendForCorrection(client, comment) {
    requestCorrection(client.id, comment)
    setPending((rows) => rows.filter((r) => r.id !== client.id))
    setExpandedId(null)
  }

  function approveClient(client) {
    activateClient(client)
    setPending((rows) => rows.filter((r) => r.id !== client.id))
    setExpandedId(null)
  }

  const tabBtn = (active) =>
    `rounded-lg px-4 py-2 text-sm font-medium transition-colors ${active ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500 hover:text-slate-700'}`

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <BackButton />
        <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Client Approvals</h1>
        <p className="mt-0.5 text-xs text-slate-500">Review client details and pricing, check approval statuses, and approve clients to make them active.</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex w-fit gap-1 rounded-xl bg-slate-100 p-1">
        <button type="button" onClick={() => { setTab('mine'); setExpandedId(null) }} className={tabBtn(tab === 'mine')}>
          Your Pending Approvals <span className="ml-1 text-slate-400">{myRows.length + myConfig.length + pcMine.length}</span>
        </button>
        <button type="button" onClick={() => { setTab('status'); setExpandedId(null) }} className={tabBtn(tab === 'status')}>
          Approval Status <span className="ml-1 text-slate-400">{statusCount}</span>
        </button>
      </div>
      <div className="relative">
        <div className="absolute -top-[22px] right-0 hidden items-center gap-1 md:flex">
          <span className="mr-0.5 text-[9px] font-medium uppercase tracking-wider text-slate-300">Preview</span>
          {[
            [1, 'Sales only'],
            [2, 'Finance only'],
            [3, 'Both'],
          ].map(([n, label]) => (
            <button
              key={n}
              type="button"
              title={label}
              onClick={() => setDemoCase((c) => (c === n ? null : n))}
              className={`h-[18px] w-[18px] rounded text-[10px] font-semibold transition-colors ${
                demoCase === n ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
              }`}
            >
              {n}
            </button>
          ))}
        </div>
        <RoleNote
          canSales={demoCase ? demoCase !== 2 : canApproveSales}
          canFinance={demoCase ? demoCase !== 1 : canApproveFinance}
        />
      </div>
      </div>

      <div className="rounded-2xl bg-white shadow-soft ring-1 ring-slate-200/70">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <SearchBox value={query} onChange={setQuery} placeholder="Search by client name…" />
          <SortMenu value={sortMode} onChange={setSortMode} />
        </div>

        <div className="border-t border-slate-100">
          {totalRowCount === 0 ? (
            <Empty
              title={tab === 'mine' ? 'Nothing waiting on your approval' : financeOnly ? 'Nothing to track' : 'Nothing else to show'}
              hint={
                tab === 'status' && financeOnly
                  ? "You'll see it here if you send a correction back. Recently activated clients are in My Clients."
                  : undefined
              }
            />
          ) : !items.length ? (
            <Empty title={`No matches for "${query}"`} />
          ) : (
            <div className="divide-y divide-slate-100">
              {pageItems.map((item) => {
                if (item.kind === 'correction') {
                  const a = item.a
                  return (
                    <div key={`c-${a.id}`} className="px-5 py-4">
                      <div className="flex items-center gap-4">
                        <ClientTile name={a.name} />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium text-slate-900">{a.name}</div>
                          <div className="mt-0.5 text-xs text-slate-400">Correction sent {a.createdAt} · waiting on {a.owner}</div>
                          {a.correctionComment && (
                            <div className="mt-2 inline-flex max-w-full items-center rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">
                              <span className="truncate">{a.correctionComment}</span>
                            </div>
                          )}
                        </div>
                        <span className="shrink-0 rounded-full bg-rose-50 px-3 py-1 text-xs font-medium text-rose-700">Correction Requested</span>
                        <Icon name="chevron" className="h-4 w-4 shrink-0 -rotate-90 text-transparent" />
                      </div>
                    </div>
                  )
                }
                if (item.kind === 'pricing') {
                  const pid = `pc-${item.c.id}`
                  return (
                    <PricingChangeRow key={pid} c={item.c} canSales={canApproveSales} canFinance={canApproveFinance} open={expandedId === pid} onToggle={() => setExpandedId(expandedId === pid ? null : pid)} onDecided={() => { setExpandedId(null); bump((n) => n + 1) }} />
                  )
                }
                if (item.kind === 'edit') {
                  const eid = `er-${item.c.id}`
                  return (
                    <EditRequestRow key={eid} c={item.c} canSales={canApproveSales} canFinance={canApproveFinance} open={expandedId === eid} onToggle={() => setExpandedId(expandedId === eid ? null : eid)} onDecided={() => { setExpandedId(null); bump((n) => n + 1) }} />
                  )
                }
                if (item.kind === 'config') {
                  const cid = `cfg-${item.c.id}`
                  return (
                    <ConfigChangeRow key={cid} c={item.c} canApprove={canApproveConfig} userName={user?.name} open={expandedId === cid} onToggle={() => setExpandedId(expandedId === cid ? null : cid)} onDecided={() => { setExpandedId(null); bump((n) => n + 1) }} />
                  )
                }
                const client = item.client
                const isOpen = expandedId === client.id
                const atFinanceStage = client.approvalStage === APPROVAL_STAGE.FINANCE_REVIEW
                return (
                  <div key={client.id} className={isOpen ? 'bg-slate-50/40' : ''}>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : client.id)}
                      className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/70"
                    >
                      <ClientTile name={client.name} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-slate-900">{client.name}</div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {client.city}, {client.state} · submitted by {client.submittedBy} · {client.submittedAt}
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${APPROVAL_STAGE_BADGE[client.approvalStage]}`}>
                        {APPROVAL_STAGE_LABEL[client.approvalStage]}
                      </span>
                      <Icon name="chevron" className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : '-rotate-90'}`} />
                    </button>
                    {isOpen && !atFinanceStage && (
                      <>
                        <ClientReviewSections
                          client={client}
                          pricing={<ClientPricingPanel client={client} readOnly />}
                          configuration={<ConfigReadOnly client={client} />}
                        />
                        <SalesReviewPanel
                          client={client}
                          canApprove={canApproveSales}
                          onApproveOnboarding={() => approveOnboardingDetails(client)}
                          onApprovePricing={() => approvePricingDetails(client)}
                          onRequestCorrection={(comment) => sendForCorrection(client, comment)}
                        />
                      </>
                    )}
                    {isOpen &&
                      atFinanceStage &&
                      (canApproveFinance ? (
                      <>
                        <ClientReviewSections
                          client={client}
                          pricingOpen
                          pricing={
                            <>
                              {client.additionalCharges?.length > 0 && (
                                <div className="border-b border-slate-100 p-5">
                                  <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Additional charges</div>
                                  <ul className="space-y-1">
                                    {client.additionalCharges.map((c) => (
                                      <li key={c.name} className="flex items-center justify-between gap-3 text-sm">
                                        <span className="text-slate-700">{c.name}</span>
                                        <span className="text-slate-500">{c.value}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              )}
                              <ClientPricingPanel client={client} readOnly />
                            </>
                          }
                          configuration={<ConfigReadOnly client={client} />}
                        />
                        <FinanceDecision client={client} onApprove={() => approveClient(client)} onRequestCorrection={(comment) => sendForCorrection(client, comment)} />
                      </>
                      ) : (
                        <div className="border-t border-slate-100 p-5">
                          <p className="text-sm text-slate-600">
                            Cleared by Sales Admin — <span className="font-medium text-sky-700">{APPROVAL_STAGE_LABEL[APPROVAL_STAGE.FINANCE_REVIEW]}</span>.
                          </p>
                          <p className="mt-1 text-xs text-slate-400">Region matrix and additional charges are Finance Admin's stage to review.</p>
                        </div>
                      ))}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <Pager total={items.length} page={page} onPage={setPage} />
      </div>
    </div>
  )
}
