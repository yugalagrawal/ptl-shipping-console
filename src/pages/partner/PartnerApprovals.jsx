import BackButton from '../../components/BackButton.jsx'
import { useEffect, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import PartnerOnboardingSummary from '../../components/PartnerOnboardingSummary.jsx'
import EditRequestChanges from '../../components/EditRequestChanges.jsx'
import { PARTNER_EDIT_REQUESTS, PEDIT_STAGE, PEDIT_STAGE_LABEL, PEDIT_STAGE_BADGE, approvePartnerEdit, rejectPartnerEdit } from '../../data/partnerEditRequests.js'
import { PAGE_SIZE, hoursAgo, sortRows, ClientTile, SearchBox, SortMenu, Pager, Empty } from '../../components/clientList.jsx'
import {
  PENDING_PARTNERS_SEED,
  PARTNER_APPROVAL_STAGE_LABEL,
  PARTNER_APPROVAL_STAGE_BADGE,
  requestPartnerCorrection,
  activatePartner,
} from '../../data/partners.js'
import { PARTNER_ACTIVATIONS_SEED, PARTNER_ACTIVATION_STATUS } from '../../data/partnerActivations.js'
import { useAuth } from '../../context/AuthContext.jsx'

// Single-stage review — unlike Client Approvals' Sales/Finance split, Supply
// Admin alone reviews everything (identity/GSTIN/billing/KYC) and is the one
// who activates the partner. Read-only for everyone; only someone with
// partner-approvals.manage gets Approve / Request Correction.
function SupplyReviewPanel({ partner, canApprove, onApprove, onRequestCorrection }) {
  const [correctionOpen, setCorrectionOpen] = useState(false)
  const [approveConfirmOpen, setApproveConfirmOpen] = useState(false)
  const [comment, setComment] = useState('')

  function sendCorrection() {
    if (!comment.trim()) return
    onRequestCorrection(comment.trim())
  }

  return (
    <div className="space-y-5 border-t border-slate-100 p-5">
      <PartnerOnboardingSummary partner={partner} />

      <p className="text-xs text-slate-400">Submitted by {partner.submittedBy} · {partner.submittedAt}</p>

      {canApprove ? (
        correctionOpen ? (
          <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/50 p-4">
            <label className="block text-xs font-medium text-slate-500">What needs to be corrected?</label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              placeholder="e.g. IFSC doesn't resolve to a recognized bank — please re-check."
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => { setCorrectionOpen(false); setComment('') }}
                className="rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!comment.trim()}
                onClick={sendCorrection}
                className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-rose-700 disabled:opacity-40"
              >
                Send back to Supply Executive
              </button>
            </div>
          </div>
        ) : approveConfirmOpen ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <p className="text-sm text-slate-600">Activate this partner? It'll show up on My Partners as Active.</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setApproveConfirmOpen(false)}
                className="rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => { onApprove(); setApproveConfirmOpen(false) }}
                className="rounded-lg bg-brand-orange px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-brand-orange-dark"
              >
                Yes, activate partner
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setApproveConfirmOpen(true)}
              className="rounded-xl bg-brand-orange px-4 py-2.5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-orange-dark"
            >
              Approve partner
            </button>
            <button
              type="button"
              onClick={() => setCorrectionOpen(true)}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50"
            >
              Request correction
            </button>
          </div>
        )
      ) : (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">Awaiting Supply Admin review.</p>
      )}
    </div>
  )
}

// An Update Partner Request: any change to an active partner's onboarding record. One approval (Supply Admin); applied only then.
function PartnerEditRow({ r, canApprove, open, onToggle, onDecided }) {
  const [correcting, setCorrecting] = useState(false)
  const [comment, setComment] = useState('')
  const pending = r.stage === PEDIT_STAGE.PENDING
  return (
    <div className={open ? 'bg-slate-50/40' : ''}>
      <button type="button" onClick={() => { onToggle(); setCorrecting(false); setComment('') }} className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/70">
        <ClientTile name={r.partnerName} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-medium text-slate-900">{r.partnerName}</div>
          <div className="mt-0.5 text-xs text-slate-400">{r.changes.length} change{r.changes.length === 1 ? '' : 's'} requested · by {r.raisedBy} · {r.raisedAt}</div>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${PEDIT_STAGE_BADGE[r.stage]}`}>{PEDIT_STAGE_LABEL[r.stage]}</span>
        <Icon name="chevron" className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : '-rotate-90'}`} />
      </button>
      {open && (
        <div className="space-y-4 border-t border-slate-100 p-5">
          <p className="text-sm text-slate-600"><span className="font-medium text-slate-800">Reason:</span> {r.reason}</p>
          <EditRequestChanges changes={r.changes} />
          {r.stage === PEDIT_STAGE.REJECTED && r.comment && (
            <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100"><span className="font-semibold">Reviewer:</span> {r.comment}</div>
          )}
          {pending && canApprove ? (
            correcting ? (
              <div className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/50 p-4">
                <label className="block text-xs font-medium text-slate-500">What needs to change?</label>
                <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} placeholder="e.g. Please attach the cancelled cheque." className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40" />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => { setCorrecting(false); setComment('') }} className="rounded-lg px-3 py-2 text-xs font-medium text-slate-500 hover:bg-white">Cancel</button>
                  <button type="button" disabled={!comment.trim()} onClick={() => { rejectPartnerEdit(r.id, comment.trim()); onDecided() }} className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-rose-700 disabled:opacity-40">Send back to requester</button>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => { approvePartnerEdit(r.id); onDecided() }} className="rounded-xl bg-brand-orange px-4 py-2.5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-orange-dark">Approve & apply changes</button>
                <button type="button" onClick={() => setCorrecting(true)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50">Request correction</button>
              </div>
            )
          ) : pending ? (
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">Awaiting Supply Admin review. The partner record stays as it is until then.</p>
          ) : null}
        </div>
      )}
    </div>
  )
}

export default function PartnerApprovals() {
  const { hasFunction } = useAuth()
  const canApprove = hasFunction('partner-approvals.manage')

  const [pending, setPending] = useState(PENDING_PARTNERS_SEED)
  const [expandedId, setExpandedId] = useState(null)
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('mine')
  const [sortMode, setSortMode] = useState('recent')
  const [page, setPage] = useState(1)
  const [, bump] = useState(0)
  useEffect(() => setPage(1), [tab, query, sortMode])

  // Single stage, so "Your Pending Approvals" is just everything waiting —
  // there's no other-stage split like Client Approvals' Sales/Finance rows.
  // "Approval Status" mirrors Client Approvals' finance-only case: the one
  // thing still worth tracking once a row leaves the pending queue is a
  // correction this viewer personally sent back (see raisedAtStage's absence
  // here — there's only one stage, so every open correction is theirs).
  const myRows = canApprove ? pending : []
  const myOpenCorrections = canApprove
    ? PARTNER_ACTIVATIONS_SEED.filter((a) => a.status === PARTNER_ACTIVATION_STATUS.CORRECTION_REQUESTED)
    : []
  const myEdits = canApprove ? PARTNER_EDIT_REQUESTS.filter((r) => r.stage === PEDIT_STAGE.PENDING) : []
  const statusEdits = PARTNER_EDIT_REQUESTS.filter((r) => (canApprove ? r.stage === PEDIT_STAGE.REJECTED : r.stage === PEDIT_STAGE.PENDING))
  const rows = tab === 'mine' ? myRows : []
  const filteredPending = rows.filter((p) => p.organisationName.toLowerCase().includes(query.trim().toLowerCase()))
  const filteredCorrections =
    tab === 'status' ? myOpenCorrections.filter((a) => a.name.toLowerCase().includes(query.trim().toLowerCase())) : []
  const statusCount = myOpenCorrections.length + statusEdits.length
  const totalRowCount = tab === 'mine' ? rows.length + myEdits.length : myOpenCorrections.length + statusEdits.length
  const pendingItems = filteredPending.map((p) => ({ kind: 'pending', key: p.id, name: p.organisationName, age: hoursAgo(p.submittedAt), partner: p }))
  const correctionItems = filteredCorrections.map((a) => ({ kind: 'correction', key: a.id, name: a.name, age: hoursAgo(a.createdAt), a }))
  const editSource = tab === 'mine' ? myEdits : statusEdits
  const editItems = editSource.filter((r) => r.partnerName.toLowerCase().includes(query.trim().toLowerCase())).map((r) => ({ kind: 'edit', key: r.id, name: r.partnerName, age: hoursAgo(r.raisedAt), r }))
  const items = sortRows([...correctionItems, ...pendingItems, ...editItems], sortMode, (i) => i.age)
  const pageItems = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
  const tabBtn = (active) =>
    `rounded-lg px-4 py-2 text-sm font-medium transition-colors ${active ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500 hover:text-slate-700'}`

  function sendForCorrection(partner, comment) {
    requestPartnerCorrection(partner.id, comment)
    setPending((rows) => rows.filter((r) => r.id !== partner.id))
    setExpandedId(null)
  }

  function approvePartnerRow(partner) {
    activatePartner(partner)
    setPending((rows) => rows.filter((r) => r.id !== partner.id))
    setExpandedId(null)
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <BackButton />
        <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Partner Approvals</h1>
        <p className="mt-0.5 text-xs text-slate-500">Review partner details, check approval statuses, and approve partners to make them active.</p>
      </div>

      <div className="flex w-fit gap-1 rounded-xl bg-slate-100 p-1">
        <button type="button" onClick={() => { setTab('mine'); setExpandedId(null) }} className={tabBtn(tab === 'mine')}>
          Your Pending Approvals <span className="ml-1 text-slate-400">{myRows.length + myEdits.length}</span>
        </button>
        <button type="button" onClick={() => { setTab('status'); setExpandedId(null) }} className={tabBtn(tab === 'status')}>
          Approval Status <span className="ml-1 text-slate-400">{statusCount}</span>
        </button>
      </div>

      <div className="rounded-2xl bg-white shadow-soft ring-1 ring-slate-200/70">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <SearchBox value={query} onChange={setQuery} placeholder="Search by partner name…" />
          <SortMenu value={sortMode} onChange={setSortMode} />
        </div>

        <div className="border-t border-slate-100">
          {totalRowCount === 0 ? (
            <Empty
              title={tab === 'mine' ? 'Nothing waiting on your approval' : 'Nothing to track'}
              hint={tab === 'status' ? "You'll see it here if you send a correction back. Recently activated partners are in My Partners." : undefined}
            />
          ) : !items.length ? (
            <Empty title={`No matches for "${query}"`} />
          ) : (
            <div className="divide-y divide-slate-100">
              {pageItems.map((item) => {
                if (item.kind === 'edit') {
                  const eid = `pe-${item.r.id}`
                  return <PartnerEditRow key={eid} r={item.r} canApprove={canApprove} open={expandedId === eid} onToggle={() => setExpandedId(expandedId === eid ? null : eid)} onDecided={() => { setExpandedId(null); bump((n) => n + 1) }} />
                }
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
                const partner = item.partner
                const isOpen = expandedId === partner.id
                return (
                  <div key={partner.id} className={isOpen ? 'bg-slate-50/40' : ''}>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isOpen ? null : partner.id)}
                      className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/70"
                    >
                      <ClientTile name={partner.organisationName} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-slate-900">{partner.organisationName}</div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {partner.city} · {partner.type} · submitted by {partner.submittedBy} · {partner.submittedAt}
                        </div>
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${PARTNER_APPROVAL_STAGE_BADGE[partner.approvalStage]}`}>
                        {PARTNER_APPROVAL_STAGE_LABEL[partner.approvalStage]}
                      </span>
                      <Icon name="chevron" className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : '-rotate-90'}`} />
                    </button>
                    {isOpen && (
                      <SupplyReviewPanel
                        partner={partner}
                        canApprove={canApprove}
                        onApprove={() => approvePartnerRow(partner)}
                        onRequestCorrection={(comment) => sendForCorrection(partner, comment)}
                      />
                    )}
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
