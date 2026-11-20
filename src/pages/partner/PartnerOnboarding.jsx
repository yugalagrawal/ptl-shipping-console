import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import BackButton from '../../components/BackButton.jsx'
import Icon from '../../components/Icon.jsx'
import { btnPrimary } from '../../components/ui.js'
import { PAGE_SIZE, hoursAgo, sortRows, ClientTile, SearchBox, SortMenu, Pager, Empty, StatusFilter } from '../../components/clientList.jsx'
import {
  PARTNER_ACTIVATIONS_SEED,
  PARTNER_ACTIVATION_STATUS_LABEL,
  PARTNER_ACTIVATION_STATUS_BADGE,
  PARTNER_ACTIVATION_RESUME_STEP,
} from '../../data/partnerActivations.js'
import { PENDING_PARTNERS_SEED, PARTNER_APPROVAL_STAGE_LABEL, PARTNER_APPROVAL_STAGE_BADGE } from '../../data/partners.js'

// Once submitted, a partner leaves PARTNER_ACTIVATIONS_SEED (see removePartnerActivation)
// and lives in PENDING_PARTNERS_SEED instead while Supply Admin
// review it — but the submitter still needs to see it under "Partner
// activation in progress" rather than it just vanishing, so it's reshaped
// into an activation-row shape here and merged in. No resume step: it's out
// of the submitter's hands until either a correction comes back or it activates.
function pendingApprovalsAsActivationRows(pendingPartners) {
  return pendingPartners.map((c) => ({
    id: c.id,
    name: c.organisationName,
    owner: c.submittedBy,
    createdAt: c.submittedAt,
    status: c.approvalStage,
  }))
}
const IN_PROGRESS_STATUS_LABEL = { ...PARTNER_ACTIVATION_STATUS_LABEL, ...PARTNER_APPROVAL_STAGE_LABEL }
const IN_PROGRESS_STATUS_BADGE = { ...PARTNER_ACTIVATION_STATUS_BADGE, ...PARTNER_APPROVAL_STAGE_BADGE }

// Latest-updated first, matching how a real "sort by updatedAt desc" query
// would return drafts.
const DRAFTS = [
  { name: 'Speedex Logistics', step: 'Organisation details', updatedAt: '3 hours ago' },
  { name: 'Nair Freight Franchise', step: 'POC details', updatedAt: '1 day ago' },
]

export default function PartnerOnboarding() {
  const location = useLocation()
  const [tab, setTab] = useState(location.state?.tab ?? 'drafts')
  const [draftsQuery, setDraftsQuery] = useState('')
  const [progressQuery, setProgressQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState([])
  const [page, setPage] = useState(1)
  const [sortMode, setSortMode] = useState('recent')
  // A partner lands here (and leaves Drafts) the moment Billing Info is
  // confirmed in the wizard — read straight off the shared seed so a status
  // set from inside the wizard (see data/partnerActivations.js) shows up here too.
  const [activations] = useState(PARTNER_ACTIVATIONS_SEED)
  // Once submitted for approval, the partner moves to PENDING_PARTNERS_SEED
  // (data/partners.js) instead — merged in here so it doesn't just disappear
  // from the submitter's view (see pendingApprovalsAsActivationRows above).
  const [pendingApprovals] = useState(PENDING_PARTNERS_SEED)
  const inProgress = [...activations, ...pendingApprovalsAsActivationRows(pendingApprovals)]

  useEffect(() => setPage(1), [tab, draftsQuery, progressQuery, statusFilter, sortMode])

  const dq = draftsQuery.trim().toLowerCase()
  const pq = progressQuery.trim().toLowerCase()
  const filteredDrafts = sortRows(DRAFTS.filter((d) => d.name.toLowerCase().includes(dq)), sortMode, (d) => hoursAgo(d.updatedAt))
  const filteredInProgress = sortRows(
    inProgress.filter(
      (p) => (statusFilter.length === 0 || statusFilter.includes(p.status)) && (p.name.toLowerCase().includes(pq) || p.owner.toLowerCase().includes(pq)),
    ),
    sortMode,
    (p) => hoursAgo(p.createdAt),
  )
  const statusOptions = Object.entries(IN_PROGRESS_STATUS_LABEL).map(([value, label]) => ({ value, label }))

  const rows = tab === 'drafts' ? filteredDrafts : filteredInProgress
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const tabBtn = (key, active) =>
    `rounded-lg px-4 py-2 text-sm font-medium transition-colors ${active ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500 hover:text-slate-700'}`

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <BackButton />
          <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Partner Onboarding</h1>
          <p className="mt-0.5 text-xs text-slate-500">Onboard new partners before they go live.</p>
        </div>
        <Link to="/partner-module/onboarding/new" className={btnPrimary}>
          <Icon name="plus" className="h-4 w-4" />
          Create partner
        </Link>
      </div>

      <div className="flex w-fit gap-1 rounded-xl bg-slate-100 p-1">
        <button type="button" onClick={() => setTab('drafts')} className={tabBtn('drafts', tab === 'drafts')}>
          Drafts <span className="ml-1 text-slate-400">{DRAFTS.length}</span>
        </button>
        <button type="button" onClick={() => setTab('in-progress')} className={tabBtn('in-progress', tab === 'in-progress')}>
          Partner activation in progress
          {inProgress.length > 0 && (
            <span className="ml-1.5 rounded-full bg-brand-orange/10 px-1.5 py-0.5 text-[11px] font-semibold text-brand-orange-dark">{inProgress.length}</span>
          )}
        </button>
      </div>

      <div className="rounded-2xl bg-white shadow-soft ring-1 ring-slate-200/70">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          {tab === 'drafts' ? (
            <>
              <SearchBox value={draftsQuery} onChange={setDraftsQuery} placeholder="Search drafts by partner name…" />
              <SortMenu value={sortMode} onChange={setSortMode} />
            </>
          ) : (
            <>
              <SearchBox value={progressQuery} onChange={setProgressQuery} placeholder="Search by partner or owner…" />
              <div className="flex flex-wrap items-center gap-2">
                <StatusFilter values={statusFilter} options={statusOptions} onChange={setStatusFilter} />
                <SortMenu value={sortMode} onChange={setSortMode} />
              </div>
            </>
          )}
        </div>

        <div className="border-t border-slate-100">
          {tab === 'drafts' &&
            (DRAFTS.length === 0 ? (
              <Empty title="No drafts in progress" hint="Create a partner and it will be saved here until you finish." />
            ) : !pageRows.length ? (
              <Empty title={`No drafts match "${draftsQuery}"`} />
            ) : (
              <div className="divide-y divide-slate-100">
                {pageRows.map((d) => (
                  <div key={d.name} className="flex items-center gap-4 px-5 py-4">
                    <ClientTile name={d.name} />
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-medium text-slate-900">{d.name}</div>
                      <div className="mt-0.5 text-xs text-slate-400">
                        Last edited {d.updatedAt} · Draft · stopped at <span className="text-slate-500">{d.step}</span>
                      </div>
                    </div>
                    <Link
                      to="/partner-module/onboarding/new"
                      className="shrink-0 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-sm font-medium text-brand-orange-dark transition-colors hover:bg-orange-50"
                    >
                      Resume
                    </Link>
                  </div>
                ))}
              </div>
            ))}

          {tab === 'in-progress' &&
            (inProgress.length === 0 ? (
              <Empty title="Nothing awaiting activation" />
            ) : !pageRows.length ? (
              <Empty title={progressQuery ? `No matches for "${progressQuery}"` : 'No partners match this status'} />
            ) : (
              <div className="divide-y divide-slate-100">
                {pageRows.map((p) => {
                  const resumeStep = PARTNER_ACTIVATION_RESUME_STEP[p.status]
                  const content = (
                    <>
                      <ClientTile name={p.name} />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-slate-900">{p.name}</div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          Created {p.createdAt} · {p.owner}
                        </div>
                        {p.correctionComment && (
                          <div className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-medium text-rose-700">
                            <span className="truncate">{p.correctionComment}</span>
                          </div>
                        )}
                      </div>
                      <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${IN_PROGRESS_STATUS_BADGE[p.status] ?? 'bg-slate-100 text-slate-500'}`}>
                        {IN_PROGRESS_STATUS_LABEL[p.status] ?? p.status}
                      </span>
                      <Icon name="chevron" className={`h-4 w-4 shrink-0 -rotate-90 ${resumeStep ? 'text-slate-400' : 'text-transparent'}`} />
                    </>
                  )
                  return resumeStep ? (
                    <Link key={p.id} to={`/partner-module/onboarding/new?step=${resumeStep}&id=${p.id}`} className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-slate-50/70">
                      {content}
                    </Link>
                  ) : (
                    <div key={p.id} className="flex items-center gap-4 px-5 py-4">
                      {content}
                    </div>
                  )
                })}
              </div>
            ))}
        </div>

        <Pager total={rows.length} page={page} onPage={setPage} />
      </div>
    </div>
  )
}
