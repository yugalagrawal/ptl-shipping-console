import { useMemo, useState } from 'react'
import BackButton from '../../components/BackButton.jsx'
import Avatar from '../../components/Avatar.jsx'
import Icon from '../../components/Icon.jsx'
import EditRequestChanges from '../../components/EditRequestChanges.jsx'
import PartnerEditRequestForm from '../../components/PartnerEditRequestForm.jsx'
import { card, thCls, tdCls, rowCls, btnSecondary } from '../../components/ui.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { PARTNERS } from '../../data/partners.js'
import { pendingPartnerEdit, lastPartnerEditDecision, withdrawPartnerEdit, PEDIT_STAGE_LABEL, PEDIT_STAGE_BADGE } from '../../data/partnerEditRequests.js'

function PartnerConfigForm({ partner, canEdit }) {
  const [editing, setEditing] = useState(false)
  const [, bump] = useState(0)
  const [showWhy, setShowWhy] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  const req = pendingPartnerEdit(partner.id)
  const decision = req ? null : lastPartnerEditDecision(partner.id)
  const editBlock = req ? 'An Update Partner Request for this partner is already awaiting approval. Withdraw it or wait for the decision before raising another.' : null


  return (
    <div className="space-y-4">
      <div className={`overflow-hidden ${card}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <Avatar name={partner.organisationName} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold text-slate-900">{partner.organisationName}</span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">{partner.type}</span>
              </div>
              <div className="text-[11px] tabular-nums text-slate-400">{partner.id}</div>
            </div>
          </div>
          {!editing && (
            <div className="flex flex-wrap items-center gap-3">
              {canEdit && (
                <button
                  type="button"
                  aria-disabled={Boolean(editBlock)}
                  onClick={() => { if (editBlock) { setShowWhy((v) => !v); return } setEditing(true); setDismissed(false) }}
                  className={`${btnSecondary} !py-2 ${editBlock ? 'opacity-50' : ''}`}
                >
                  <Icon name="edit" className="h-4 w-4" />
                  Update Partner Request
                </button>
              )}
              {!canEdit && <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500">View only</span>}
            </div>
          )}
        </div>
      </div>

      {!editing && showWhy && editBlock && (
        <div className="flex items-start justify-between gap-3 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-100">
          <div className="flex gap-3 text-sm text-amber-900">
            <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div><span className="font-semibold">Can't raise an Update Partner Request right now.</span> {editBlock}</div>
          </div>
          <button type="button" onClick={() => setShowWhy(false)} className="shrink-0 text-xs font-medium text-amber-700 hover:underline">Close</button>
        </div>
      )}
      {!editing && req && (
        <div className="space-y-3 rounded-2xl bg-violet-50 p-4 ring-1 ring-violet-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-violet-900">
              <span className={`mr-2 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${PEDIT_STAGE_BADGE[req.stage]}`}>{PEDIT_STAGE_LABEL[req.stage]}</span>
              {req.changes.length} change{req.changes.length === 1 ? '' : 's'} requested by {req.raisedBy}. The partner record stays as it is until approved.
            </div>
            {canEdit && <button type="button" onClick={() => { withdrawPartnerEdit(req.id); bump((n) => n + 1) }} className="text-xs font-medium text-slate-500 hover:text-slate-800">Withdraw request</button>}
          </div>
          <EditRequestChanges changes={req.changes} />
        </div>
      )}
      {!editing && !req && decision && !dismissed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-rose-50 p-4 ring-1 ring-rose-100">
          <div className="text-sm text-rose-800"><span className="font-semibold">Your Update Partner Request was sent back:</span> {decision.comment}</div>
          <button type="button" onClick={() => setDismissed(true)} className="text-xs font-medium text-rose-700 hover:underline">Dismiss</button>
        </div>
      )}

      {editing ? (
        <PartnerEditRequestForm partner={partner} onCancel={() => setEditing(false)} onSubmitted={() => { setEditing(false); bump((n) => n + 1) }} />
      ) : (
        <div className={`flex flex-col items-center px-6 py-14 text-center ${card}`}>
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Icon name="settings" className="h-6 w-6" />
          </span>
          <div className="mt-4 flex items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-900">Partner settings</h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Coming soon</span>
          </div>
          <p className="mt-1 max-w-sm text-sm text-slate-500">Still being scoped. For now, use Update Partner Request to change this partner's details.</p>
        </div>
      )}
    </div>
  )
}

export default function PartnerConfiguration() {
  const { hasFunction } = useAuth()
  const canEdit = hasFunction('partner-configuration.manage')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState(null)
  const selected = PARTNERS.find((p) => p.id === selectedId) ?? null

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return PARTNERS.filter((p) => !q || p.organisationName.toLowerCase().includes(q) || (p.city ?? '').toLowerCase().includes(q) || (p.type ?? '').toLowerCase().includes(q))
  }, [query])

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        {selected ? (
          <button type="button" onClick={() => setSelectedId(null)} className="mb-2 inline-flex items-center gap-1.5 rounded-lg py-1 pr-2 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900">
            <Icon name="arrow-left" className="h-3.5 w-3.5" />
            Back to partner list
          </button>
        ) : (
          <BackButton />
        )}
        <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Partner Configuration</h1>
        <p className="mt-0.5 text-xs text-slate-500">Operational settings for each partner.</p>
      </div>

      {selected ? (
        <PartnerConfigForm key={selected.id} partner={selected} canEdit={canEdit} />
      ) : (
        <>
          <div className="relative max-w-sm">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input type="text" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by partner, city or type…" className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40" />
          </div>
          <div className={`overflow-hidden ${card}`}>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  <th className={thCls}>Partner</th>
                  <th className={thCls}>Type</th>
                  <th className={thCls}>Status</th>
                  <th className={`${thCls} text-right`}>View / Edit</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  return (
                    <tr key={p.id} className={`${rowCls} cursor-pointer`} onClick={() => setSelectedId(p.id)}>
                      <td className={tdCls}>
                        <div className="flex items-center gap-2.5">
                          <Avatar name={p.organisationName} size="sm" />
                          <div>
                            <div className="font-semibold text-slate-900">{p.organisationName}</div>
                            <div className="text-[11px] tabular-nums text-slate-400">{p.id}</div>
                          </div>
                        </div>
                      </td>
                      <td className={tdCls}>{p.type}</td>
                      <td className={tdCls}>
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${p.status === 'Active' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>{p.status}</span>
                      </td>
                      <td className={`${tdCls} text-right`}><span className="font-medium text-brand-orange-dark">View / Edit ›</span></td>
                    </tr>
                  )
                })}
                {rows.length === 0 && <tr><td colSpan={4} className="px-6 py-8 text-center text-sm text-slate-400">No partners match{query ? ` "${query}"` : ''}.</td></tr>}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
