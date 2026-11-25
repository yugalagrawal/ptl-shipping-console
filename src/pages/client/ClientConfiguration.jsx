import BackButton from '../../components/BackButton.jsx'
import { useSearchParams } from 'react-router-dom'
import { Fragment, useEffect, useMemo, useState } from 'react'
import Avatar from '../../components/Avatar.jsx'
import Icon from '../../components/Icon.jsx'
import { card, thCls, tdCls, rowCls, btnPrimary, btnSecondary } from '../../components/ui.js'
import { ACTIVE_CLIENTS_SEED, PENDING_CLIENTS_SEED, APPROVAL_STAGE_LABEL, APPROVAL_STAGE_BADGE, clientCodeFor, clientPricings, pricingKey } from '../../data/clients.js'
import { PRICING_MODES } from '../../data/pricing.js'
import { RATE_CARDS } from '../../data/standardRateCards.js'
import { groupById } from '../../data/groups.js'
import { hoursAgo } from '../../components/clientList.jsx'
import { ColumnTh, SortPanel, MultiSelectPanel } from '../../components/ColumnMenu.jsx'
import { CLIENT_CONFIG_TABS, CLIENT_CONFIG_FIELDS_BY_ID, DOCKET_SERIES_ASSIGNED, getClientConfigValues, getClientConfigUpdatedAt, defaultClientConfigValues } from '../../data/clientConfigFields.js'
import { fmtDocket } from '../../data/docketNumber.js'
import { validateRanges, rangeUsage, takenRanges, suggestBlock, blockOfNumber, extendTo, SERIES_DIGITS } from '../../data/docketSeries.js'
import { peekNextDocketNumber } from '../../data/dockets.js'
import { getConsignorsForClient, addConsignorForClient, updateConsignorForClient, removeConsignorForClient } from '../../data/consignors.js'
import { getConsigneesForClient, addConsigneeForClient, updateConsigneeForClient, removeConsigneeForClient } from '../../data/consignees.js'
import ConfirmDialog from '../../components/ConfirmDialog.jsx'
import PartyFormModal from '../../components/PartyFormModal.jsx'
import { guessSiteType } from '../../data/parties.js'
import { useAuth } from '../../context/AuthContext.jsx'
import AddPricingFlow from '../../components/AddPricingFlow.jsx'
import ClientEditRequestForm from '../../components/ClientEditRequestForm.jsx'
import EditRequestChanges from '../../components/EditRequestChanges.jsx'
import { pendingEditRequests, lastEditDecision, withdrawEditRequest, EDIT_STAGE_LABEL, EDIT_STAGE_BADGE } from '../../data/clientEditRequests.js'
import PricingPreviewModal from '../../components/PricingPreviewModal.jsx'
import { submitPricingChange, pendingPricingChange, lastPricingDecision, withdrawPricingChange, PRICING_CHANGE_LABEL, PRICING_CHANGE_BADGE } from '../../data/pricingChanges.js'
import { submitConfigChange, pendingConfigChange, lastConfigDecision, withdrawConfigChange, CONFIG_CHANGE_STATUS, CONFIG_CHANGE_LABEL, CONFIG_CHANGE_BADGE } from '../../data/configChanges.js'

// One field row — label on the left, its dropdown on the right. Only
// deliberately-changed fields get a callout (an "Overridden" badge) — a
// field still on its "Preferred Ideal" default stays visually quiet, so the
// handful of real overrides actually stand out instead of getting lost among
// 30 identical "Preferred default" captions.
// `firstTime`: a client being onboarded for the first time has nothing to "override", so no Overridden tags.
// `changeFrom`: set when an approver is looking at a requested change — the live value this field would replace.
function ConfigField({ field, value, onChange, readOnly, firstTime, changeFrom, changeKind = 'request' }) {
  const requested = changeFrom !== undefined
  const isDefault = firstTime || requested || value === field.default
  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1.5 text-xs text-slate-400">
        {field.label}
        {requested && (
          <span className={`shrink-0 whitespace-nowrap rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${changeKind === 'default' ? 'bg-brand-orange/10 text-brand-orange-dark' : 'bg-violet-100 text-violet-700'}`}>
            {changeKind === 'default' ? 'Changed' : 'Change requested'}
          </span>
        )}
        {!isDefault && (
          <span className="rounded-full bg-brand-orange/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-orange-dark">Overridden</span>
        )}
      </span>
      <select
        value={value}
        disabled={readOnly}
        onChange={(e) => onChange(field.id, e.target.value)}
        className={`w-full rounded-lg border bg-white px-3 py-1.5 text-sm font-medium text-slate-900 focus:outline focus:outline-2 focus:outline-brand-orange/40 disabled:cursor-not-allowed disabled:text-slate-500 ${
          requested ? (changeKind === 'default' ? 'border-brand-orange/40' : 'border-violet-400 bg-violet-50/40') : isDefault ? 'border-slate-200' : 'border-brand-orange/40'
        }`}
      >
        {field.options.map((opt) => (
          <option key={opt} value={opt}>
            {opt}
          </option>
        ))}
      </select>
      {requested && (
        <span className="mt-1 block text-[11px] text-slate-400">
          {changeKind === 'default' ? 'Default' : 'Live now'}: <span className={changeKind === 'default' ? '' : 'line-through'}>{changeFrom}</span>
        </span>
      )}
    </label>
  )
}

// One card groups a handful of closely related fields under a titled,
// icon-led header — the 30 fields are too many to scan as one flat grid, so
// they're partitioned first by tab (see CLIENT_CONFIG_TABS), then further
// into these full-width cards. Every field is still a plain dropdown; this
// is layout only. Stacked full-width (not a side-by-side grid of cards) so a
// 3-card tab reads top-to-bottom instead of leaving an odd half-width card.
// Assigned Series editor — shown right under the Docket Series dropdown when
// it's set to Assigned Series. One row per From–To range; dockets draw from
// them in order, and the system's auto numbering skips them everywhere else.
const clientName = (id) => [...ACTIVE_CLIENTS_SEED, ...PENDING_CLIENTS_SEED].find((c) => c.id === id)?.name ?? id
const newRange = () => ({ id: `rng-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, from: '', to: '' })

function SeriesPanel({ clientId, ranges, onChange, readOnly }) {
  const errors = validateRanges(clientId, ranges, clientName)
  const taken = takenRanges(clientId)
  // A From–To row is always there, prefilled with the next series that's free in
  // the chosen mode; "+ Add series" opens another.
  const [mode, setMode] = useState('Surface')
  const autoNext = peekNextDocketNumber()
  const addSeries = () => {
    const b = suggestBlock(clientId, ranges, 100, mode, autoNext)
    onChange([...ranges, { ...newRange(), ...(b ?? {}) }])
  }
  const untouched = ranges.every((r) => !r.from && !r.to)
  useEffect(() => {
    if (readOnly || !untouched) return
    const b = suggestBlock(clientId, [], 100, mode, autoNext)
    if (b) onChange(ranges.length ? ranges.map((r, j) => (j === 0 ? { ...r, ...b } : r)) : [{ ...newRange(), ...b }])
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [readOnly, untouched])
  const setRow = (i, patch) => onChange(ranges.map((r, j) => (j === i ? { ...r, ...patch } : r)))
  const digits = (v) => v.replace(/\D/g, '').slice(0, SERIES_DIGITS)
  const input = 'w-full rounded-lg border bg-white px-3 py-2 text-sm tabular-nums text-slate-800 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40 disabled:bg-slate-50 disabled:text-slate-500'
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4 sm:col-span-2 lg:col-span-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="text-sm font-medium text-slate-700">Series ranges</p>
        {!readOnly && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="inline-flex rounded-lg bg-slate-100 p-0.5 font-medium">
              {['Surface', 'Air', 'Rail', 'Water/Other'].map((m) => (
                <button key={m} type="button" onClick={() => setMode(m)} className={`rounded-md px-2.5 py-0.5 ${mode === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>{m}</button>
              ))}
            </span>
            <button type="button" onClick={addSeries} className="font-medium text-brand-orange-dark hover:underline">+ Add {mode} series</button>
          </div>
        )}
      </div>
      <p className="text-[11px] text-slate-400">
        Auto numbering is at <span className="font-mono">{fmtDocket(peekNextDocketNumber())}</span> (Surface) and skips every assigned series.
        {taken.length > 0 && (
          <details className="mt-1 inline-block align-top">
            <summary className="ml-1 inline cursor-pointer font-medium text-slate-500">Taken by other clients ({taken.length})</summary>
            <ul className="mt-1 space-y-0.5 text-slate-500">
              {taken.map((t) => <li key={`${t.clientId}-${t.from}`}><span className="text-slate-600">{clientName(t.clientId)}</span> <span className="font-mono">{t.from} – {t.to}</span></li>)}
            </ul>
          </details>
        )}
      </p>
      {ranges.map((r, i) => {
        const usage = rangeUsage(clientId, r)
        const err = errors[i]
        const status = !usage ? null : usage.remaining === 0 ? 'Exhausted' : ranges.slice(0, i).every((p) => (rangeUsage(clientId, p)?.remaining ?? 0) === 0) ? 'Active' : 'Queued'
        return (
          <div key={r.id} className="space-y-1">
            <div className="grid items-center gap-2.5 sm:grid-cols-[1fr_1fr_1.4fr_auto]">
              <input value={r.from} disabled={readOnly} onChange={(e) => setRow(i, { from: digits(e.target.value) })} placeholder="From" inputMode="numeric" aria-label={`Series ${i + 1} from`} className={`${input} ${err ? 'border-red-300' : 'border-slate-200'}`} />
              <input value={r.to} disabled={readOnly} onChange={(e) => setRow(i, { to: digits(e.target.value) })} placeholder="To" inputMode="numeric" aria-label={`Series ${i + 1} to`} className={`${input} ${err ? 'border-red-300' : 'border-slate-200'}`} />
              <div className="flex items-center gap-2 text-xs text-slate-500">
                {usage ? (
                  <>
                    <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-brand-orange" style={{ width: `${Math.round((usage.used / usage.total) * 100)}%` }} /></div>
                    <span>{usage.total.toLocaleString('en-IN')} numbers · {usage.used.toLocaleString('en-IN')} used · <span className={usage.remaining === 0 ? 'font-medium text-red-600' : 'font-medium text-slate-700'}>{usage.remaining.toLocaleString('en-IN')} left</span></span>
                    <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200">{blockOfNumber(r.from)?.assigned}</span>
                    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${status === 'Active' ? 'bg-emerald-100 text-emerald-700' : status === 'Exhausted' ? 'bg-red-100 text-red-700' : 'bg-slate-200 text-slate-600'}`}>{status}</span>
                  </>
                ) : null}
              </div>
              {!readOnly && ranges.length > 1 && (
                <button type="button" onClick={() => onChange(ranges.filter((_, j) => j !== i))} disabled={!!usage && usage.used > 0} title={usage && usage.used > 0 ? 'Numbers already used — can\'t remove' : 'Remove series'} className="text-slate-400 hover:text-rose-500 disabled:cursor-not-allowed disabled:opacity-30">
                  <Icon name="trash" className="h-4 w-4" />
                </button>
              )}
            </div>
            {!readOnly && usage && !err && (
              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                {[100, 500, 1000, 5000].map((n) => (
                  <button key={n} type="button" onClick={() => setRow(i, { to: extendTo(r.to, n) })} className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-medium text-slate-600 hover:border-brand-orange/40 hover:text-brand-orange-dark">
                    +{n.toLocaleString('en-IN')}
                  </button>
                ))}
              </div>
            )}
            {err && ranges[i].from && ranges[i].to && <p className="text-xs text-red-600">{err}</p>}
          </div>
        )
      })}
    </div>
  )
}

// "Pricing Conditions" — laid out like the docket's Pricing list: a charge per row with when it applies.
// Others is a group: it expands into every other client charge, each with its own condition.
function ConditionRow({ field, value, onChange, readOnly, indent }) {
  const isDefault = value === field.default
  return (
    <div className={`flex items-center justify-between gap-4 px-4 py-2.5 text-sm ${indent ? 'bg-slate-50/50 pl-11' : ''}`}>
      <span className="flex items-center gap-2 font-medium text-slate-700">
        {field.label}
        {!isDefault && <span className="rounded-full bg-brand-orange/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-orange-dark">Overridden</span>}
      </span>
      <select
        aria-label={field.label}
        value={value}
        disabled={readOnly}
        onChange={(e) => onChange(field.id, e.target.value)}
        className={`w-72 rounded-xl border bg-slate-50/60 px-3 py-2 text-sm text-slate-800 focus:bg-white focus:outline focus:outline-2 focus:outline-brand-orange/40 disabled:cursor-not-allowed disabled:opacity-60 ${isDefault ? 'border-slate-200' : 'border-brand-orange/40'}`}
      >
        {field.options.map((opt) => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    </div>
  )
}

function PricingConditionsList({ fieldIds, othersFieldIds, values, onChange, readOnly }) {
  const [open, setOpen] = useState(false)
  const applied = othersFieldIds.filter((id) => values[id] === 'Always').length
  return (
    <div className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-100">
      {fieldIds.map((id) => <ConditionRow key={id} field={CLIENT_CONFIG_FIELDS_BY_ID[id]} value={values[id]} onChange={onChange} readOnly={readOnly} />)}
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center justify-between gap-4 px-4 py-2.5 text-left text-sm hover:bg-slate-50/70">
        <span className="flex items-center gap-2 font-medium text-slate-700">
          <Icon name="chevron" className={`h-4 w-4 text-slate-400 transition-transform ${open ? '' : '-rotate-90'}`} />
          Others <span className="font-normal text-slate-400">— every other client charge</span>
        </span>
        <span className="text-xs font-medium text-slate-500">{applied} of {othersFieldIds.length} applied</span>
      </button>
      {open && othersFieldIds.map((id) => <ConditionRow key={id} indent field={CLIENT_CONFIG_FIELDS_BY_ID[id]} value={values[id]} onChange={onChange} readOnly={readOnly} />)}
    </div>
  )
}

export function ConfigCard({ title, fieldIds, othersFieldIds, layout, columns, rows, values, onChange, readOnly, clientId, yetToBuild, comingSoon, firstTime, diff, diffKind }) {
  return (
    <div className={`overflow-hidden ${card}`}>
      <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-2.5 text-sm font-semibold text-slate-900">
        {title}
        {yetToBuild && <span className="ml-auto rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Yet to be built</span>}
        {comingSoon && <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Coming soon</span>}
      </div>
      <div className="relative px-5 py-4">
      {comingSoon && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <span className="-rotate-6 rounded-2xl bg-white/85 px-7 py-2 text-4xl font-extrabold uppercase tracking-tight text-slate-700/80 shadow-soft ring-1 ring-slate-200">Coming soon</span>
        </div>
      )}
      <div className={comingSoon ? 'pointer-events-none select-none space-y-4 opacity-45' : 'space-y-4'} aria-hidden={comingSoon || undefined}>
      {layout === 'conditions' ? (
        <PricingConditionsList fieldIds={fieldIds} othersFieldIds={othersFieldIds} values={values} onChange={onChange} readOnly={readOnly} />
      ) : rows ? (
        <div className="space-y-4">
          {rows.map((row, i) => (
            <Fragment key={i}>
              <div className={`grid gap-x-6 gap-y-4 sm:grid-cols-2 ${row.length >= 4 ? 'lg:grid-cols-4' : row.length === 3 ? 'lg:grid-cols-3' : ''}`}>
                {row.map((fieldId) => <ConfigField key={fieldId} field={CLIENT_CONFIG_FIELDS_BY_ID[fieldId]} value={values[fieldId]} onChange={onChange} readOnly={readOnly} firstTime={firstTime || Boolean(diff)} changeFrom={diff?.[fieldId]} changeKind={diffKind} />)}
              </div>
              {row.includes('docket-series') && values['docket-series'] === DOCKET_SERIES_ASSIGNED && (
                <SeriesPanel clientId={clientId} ranges={values['docket-series-ranges'] ?? []} onChange={(next) => onChange('docket-series-ranges', next)} readOnly={readOnly} />
              )}
            </Fragment>
          ))}
        </div>
      ) : (
      <div className={`grid gap-x-6 gap-y-4 sm:grid-cols-2 ${columns === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} ${yetToBuild ? 'pointer-events-none opacity-50' : ''}`}>
        {fieldIds.map((fieldId) => (
          <Fragment key={fieldId}>
            <ConfigField field={CLIENT_CONFIG_FIELDS_BY_ID[fieldId]} value={values[fieldId]} onChange={onChange} readOnly={readOnly || yetToBuild} firstTime={firstTime || Boolean(diff)} changeFrom={diff?.[fieldId]} changeKind={diffKind} />
          </Fragment>
        ))}
        {fieldIds.includes('docket-series') && values['docket-series'] === DOCKET_SERIES_ASSIGNED && (
          <SeriesPanel clientId={clientId} ranges={values['docket-series-ranges'] ?? []} onChange={(next) => onChange('docket-series-ranges', next)} readOnly={readOnly} />
        )}
      </div>
      )}
      </div>
      </div>
    </div>
  )
}

// Confirm-before-remove dialog: what is going, from where, and what stays — in as few words as possible.
function ConfirmRemoveModal({ kind, party, clientName, onCancel, onConfirm }) {
  const label = kind === 'consignor' ? 'Consignor' : 'Consignee'
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4" onClick={onCancel}>
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-soft" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 pb-5 pt-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-50 text-brand-orange-dark">
              <Icon name="trash" className="h-5 w-5" />
            </span>
            <h3 className="text-base font-semibold text-slate-900">Remove {label.toLowerCase()} from {clientName}?</h3>
          </div>

          <div className="mt-4 flex items-center gap-3 rounded-xl px-4 py-3 ring-1 ring-slate-200">
            <Avatar name={party.partyName} size="sm" />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-slate-900">{party.partyName}</div>
              <div className="truncate text-[11px] text-slate-400">
                {party.sites.length} {party.sites.length === 1 ? 'site' : 'sites'} · {party.pocName}
              </div>
            </div>
          </div>

          <ul className="mt-4 space-y-1.5 text-sm text-slate-500">
            <li className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-orange" />Not available for {clientName} {kind === 'consignor' ? 'pickups' : 'deliveries'} anymore</li>
            <li className="flex gap-2"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300" />Stays in the {label} master and other clients</li>
          </ul>
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-100 px-6 py-3">
          <button type="button" onClick={onCancel} className={btnSecondary}>
            Cancel
          </button>
          <button type="button" onClick={onConfirm} className={btnPrimary}>
            Remove {label.toLowerCase()}
          </button>
        </div>
      </div>
    </div>
  )
}

// One list card, reused for both Consignor and Consignee sub-tabs — same
// layout, same Edit/Remove actions, only the data source and copy differ.
function PartyListCard({ label, parties, canEdit, onAdd, onEdit, onRemove, emptyHint }) {
  const [expandedId, setExpandedId] = useState(null)
  return (
    <div className={`overflow-hidden ${card}`}>
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-2.5">
        <div>
          <div className="text-sm font-semibold text-slate-900">Mapped {label.toLowerCase()}s</div>
          <p className="text-xs text-slate-400">{emptyHint}</p>
        </div>
        {canEdit && (
          <button type="button" onClick={onAdd} className={`${btnPrimary} !py-2`}>
            <Icon name="plus" className="h-3.5 w-3.5" />
            Add {label}
          </button>
        )}
      </div>
      {parties.length === 0 ? (
        <div className="px-6 py-8 text-center text-sm text-slate-400">No {label.toLowerCase()}s mapped yet.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] table-fixed text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-[11px] font-medium uppercase tracking-wider text-slate-400">
                <th className="w-[34%] px-5 py-2">{label}</th>
                <th className="w-[28%] px-3 py-2">{label} POC</th>
                <th className="px-3 py-2">Sites</th>
                {canEdit && <th className="w-36 px-5 py-2" />}
              </tr>
            </thead>
            <tbody>
              {parties.map((p) => {
                const open = expandedId === p.id
                const types = [...new Set(p.sites.map((x) => x.siteType ?? guessSiteType(x, p)))]
                return (
                  <Fragment key={p.id}>
                    <tr className={`${open ? '' : 'border-b border-slate-100'} last:border-0`}>
                      <td className="px-5 py-2">
                        <div className="truncate font-semibold text-slate-900" title={p.partyName}>{p.partyName}</div>
                        {p.company && <div className="truncate text-[11px] text-slate-400">{p.company}</div>}
                      </td>
                      <td className="px-3 py-2">
                        <div className="truncate text-slate-800">{p.pocName}</div>
                        <div className="text-[11px] tabular-nums text-slate-400">+91 {p.pocPhone}</div>
                        {p.pocEmail && <div className="truncate text-[11px] text-slate-400" title={p.pocEmail}>{p.pocEmail}</div>}
                      </td>
                      <td className="px-3 py-2">
                        <button type="button" onClick={() => setExpandedId(open ? null : p.id)} aria-expanded={open} className="inline-flex items-center gap-1 text-sm font-medium text-brand-orange-dark hover:underline">
                          {p.sites.length} {p.sites.length === 1 ? 'site' : 'sites'}
                          <Icon name="chevron" className={`h-3.5 w-3.5 transition-transform ${open ? 'rotate-180' : ''}`} />
                        </button>
                        {types.length > 0 && <div className="truncate text-[11px] text-slate-400">{types.join(', ')}</div>}
                      </td>
                      {canEdit && (
                        <td className="whitespace-nowrap px-5 py-2 text-right">
                          <button type="button" onClick={() => onEdit(p)} className="mr-3 text-sm font-medium text-brand-orange-dark hover:underline">Edit</button>
                          <button type="button" onClick={() => onRemove(p)} className="text-sm font-medium text-slate-400 hover:text-rose-500">Remove</button>
                        </td>
                      )}
                    </tr>
                    {open && (
                      <tr className="border-b border-slate-100 last:border-0">
                        <td colSpan={canEdit ? 4 : 3} className="px-5 pb-3 pt-0">
                          <div className="overflow-hidden rounded-lg ring-1 ring-slate-200">
                            <table className="w-full table-fixed text-sm">
                              <thead>
                                <tr className="bg-slate-50 text-left text-[11px] font-medium uppercase tracking-wider text-slate-400">
                                  <th className="w-[26%] px-3 py-1.5">Site type</th>
                                  <th className="w-[26%] px-3 py-1.5">City – Pincode</th>
                                  <th className="px-3 py-1.5">Site POC</th>
                                </tr>
                              </thead>
                              <tbody>
                                {p.sites.map((st, i) => (
                                  <tr key={st.id ?? i} className="border-t border-slate-100 align-top text-slate-800">
                                    <td className="truncate px-3 py-2 font-medium">{st.siteType ?? guessSiteType(st, p)}</td>
                                    <td className="truncate px-3 py-2">{st.city} – <span className="tabular-nums">{st.pincode}</span></td>
                                    <td className="px-3 py-2">
                                      {st.pocName || st.pocPhone || st.pocEmail ? (
                                        <>
                                          <div className="truncate">{st.pocName || '—'}</div>
                                          <div className="truncate text-[11px] tabular-nums text-slate-400">{st.pocPhone ? `+91 ${st.pocPhone}` : '—'}</div>
                                          <div className="truncate text-[11px] text-slate-400">{st.pocEmail || '—'}</div>
                                        </>
                                      ) : (
                                        <span className="text-slate-400">—</span>
                                      )}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

function ConsignorConsigneeTab({ client, canEdit }) {
  const [subTab, setSubTab] = useState('consignor')
  const [tick, setTick] = useState(0)
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingParty, setEditingParty] = useState(null)
  const [removingParty, setRemovingParty] = useState(null)
  const consignors = useMemo(() => getConsignorsForClient(client.id), [client.id, tick])
  const consignees = useMemo(() => getConsigneesForClient(client.id), [client.id, tick])

  const [pendingEdit, setPendingEdit] = useState(null)

  function handleSave(fullForm) {
    if (editingParty && !pendingEdit) {
      setPendingEdit(fullForm)
      return
    }
    const { clientIds: _ignored, ...form } = fullForm
    setPendingEdit(null)
    if (subTab === 'consignor') {
      if (editingParty) updateConsignorForClient(client.id, editingParty.id, form)
      else addConsignorForClient(client.id, form)
    } else if (editingParty) {
      updateConsigneeForClient(client.id, editingParty.id, form)
    } else {
      addConsigneeForClient(client.id, form)
    }
    setShowAddModal(false)
    setEditingParty(null)
    setTick((t) => t + 1)
  }

  function handleConfirmRemove() {
    if (subTab === 'consignor') removeConsignorForClient(client.id, removingParty.id)
    else removeConsigneeForClient(client.id, removingParty.id)
    setRemovingParty(null)
    setTick((t) => t + 1)
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-1 rounded-xl bg-slate-100 p-1 text-sm sm:w-fit">
        {[
          ['consignor', 'Consignor', consignors.length],
          ['consignee', 'Consignee', consignees.length],
        ].map(([key, label, n]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSubTab(key)}
            className={`rounded-lg px-4 py-2 font-medium transition-colors ${subTab === key ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500 hover:text-slate-700'}`}
          >
            {label} <span className="text-slate-400">({n})</span>
          </button>
        ))}
      </div>

      {subTab === 'consignor' && (
        <PartyListCard
          label="Consignor"
          parties={consignors}
          canEdit={canEdit}
          onAdd={() => setShowAddModal(true)}
          onEdit={setEditingParty}
          onRemove={setRemovingParty}
          emptyHint="Pickup locations available for this client during booking."
        />
      )}

      {subTab === 'consignee' && (
        <div className="space-y-4">
          <PartyListCard
            label="Consignee"
            parties={consignees}
            canEdit={canEdit}
            onAdd={() => setShowAddModal(true)}
            onEdit={setEditingParty}
            onRemove={setRemovingParty}
            emptyHint="Delivery locations recorded for this client, in case one's needed ahead of a booking."
          />
        </div>
      )}

      {(showAddModal || editingParty) && (
        <PartyFormModal
          kind={subTab}
          companyDefault={client.name}
          initial={editingParty}
          onClose={() => {
            setShowAddModal(false)
            setEditingParty(null)
          }}
          onSave={handleSave}
        />
      )}

      <ConfirmDialog
        open={!!pendingEdit}
        title={`Save changes to this ${subTab}?`}
        message={pendingEdit && `Are you sure? "${pendingEdit.partyName}" will be updated everywhere it's used, including the Consignor/Consignee master.`}
        confirmLabel="Yes, save"
        cancelLabel="Cancel"
        onConfirm={() => handleSave(pendingEdit)}
        onCancel={() => setPendingEdit(null)}
      />

      {removingParty && (
        <ConfirmRemoveModal
          kind={subTab}
          party={removingParty}
          clientName={client.name}
          onCancel={() => setRemovingParty(null)}
          onConfirm={handleConfirmRemove}
        />
      )}
    </div>
  )
}

// Which rate cards / pricings this client has, per transport mode — view only.
// Modes and rate cards are set during client onboarding; a new pricing for an active
// client is added here and goes through Sales Admin then Finance Admin approval.
function RateCardsByMode({ client, canAdd }) {
  const { user } = useAuth()
  const [adding, setAdding] = useState(false)
  const [dismissed, setDismissed] = useState(false)
  const [preview, setPreview] = useState(null)
  const [, bump] = useState(0)
  const pending = pendingPricingChange(client.id)
  const rejected = !pending && !dismissed ? lastPricingDecision(client.id) : null
  const pricings = clientPricings(client, (code) => RATE_CARDS.find((c) => c.code === code)?.name ?? code)
  return (
    <section className={card}>
      <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 px-5 py-2.5">
        <span className="text-sm font-semibold text-slate-900">Rate cards by mode</span>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-400">{pricings.length} {pricings.length === 1 ? 'pricing' : 'pricings'} on this client</span>
          {canAdd && (
            <button
              type="button"
              disabled={Boolean(pending)}
              onClick={() => setAdding(true)}
              title={pending ? 'A new pricing is already awaiting approval' : undefined}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand-orange px-3 py-1.5 text-xs font-semibold text-white shadow-soft transition-colors hover:bg-brand-orange-dark disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:hover:bg-slate-200"
            >
              <Icon name="plus" className="h-3.5 w-3.5" />
              Add new pricing
            </button>
          )}
        </div>
      </div>
      {pending && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-100 bg-violet-50/60 px-5 py-3 text-sm text-violet-900">
          <div>
            <span className={`mr-2 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${PRICING_CHANGE_BADGE[pending.stage]}`}>{PRICING_CHANGE_LABEL[pending.stage]}</span>
            <span className="font-semibold">{pending.pricing.name}</span> · {pending.pricing.modes.join(', ')} — it joins this client only after approval.
          </div>
          {canAdd && (
            <button type="button" onClick={() => { withdrawPricingChange(pending.id); bump((n) => n + 1) }} className="text-xs font-medium text-slate-500 hover:text-slate-800">
              Withdraw request
            </button>
          )}
        </div>
      )}
      {rejected && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-100 bg-rose-50 px-5 py-3 text-sm text-rose-800">
          <div><span className="font-semibold">{rejected.pricing.name} was sent back:</span> {rejected.comment}</div>
          <button type="button" onClick={() => setDismissed(true)} className="text-xs font-medium text-rose-700 hover:underline">Dismiss</button>
        </div>
      )}
      {preview && <PricingPreviewModal client={client} pricing={preview} onClose={() => setPreview(null)} status={preview === pending?.pricing ? <span className="rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700">Pending approval</span> : null} />}
      <AddPricingFlow
        open={adding}
        onClose={() => setAdding(false)}
        client={client}
        existingNames={pricings.map((p) => p.pricingName || p.name)}
        onSubmit={(pricing) => { submitPricingChange(client, pricing, user?.name); bump((n) => n + 1) }}
      />
      <div className="grid gap-3 p-4 sm:grid-cols-2">
        {PRICING_MODES.map((m) => {
          const list = pricings.filter((p) => p.modes.includes(m))
          const pendingHere = pending?.pricing.modes.includes(m)
          return (
            <div key={m} className={`rounded-xl p-3.5 ${list.length ? 'bg-white ring-1 ring-slate-200' : 'border border-dashed border-slate-300 bg-slate-50/60'}`}>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <span className={`h-2 w-2 rounded-full ${list.length ? 'bg-brand-orange' : 'bg-slate-300'}`} />
                  {m}
                </span>
                <span className="text-xs text-slate-400">{list.length ? `${list.length} rate ${list.length === 1 ? 'card' : 'cards'}` : 'None'}</span>
              </div>
              <div className="mt-3 flex min-h-[32px] flex-wrap items-center gap-2">
                {list.length === 0 && !pendingHere && <span className="text-xs text-slate-300">Not set up</span>}
                {pendingHere && (
                  <button type="button" onClick={() => setPreview(pending.pricing)} title="Preview rate card" className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-violet-300 bg-violet-50/60 px-2.5 py-1 text-xs text-violet-700 transition-colors hover:bg-violet-100">
                    <span className="font-medium">{pending.pricing.name}</span>
                    <span className="text-violet-400">pending approval</span>
                  </button>
                )}
                {list.map((p) => {
                  const byRegion = Object.entries(p.intraByRegion ?? {})
                  return (
                    <div key={pricingKey(p)} className="max-w-full">
                      <button type="button" onClick={() => setPreview(p)} title="Preview rate card" className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1 text-xs text-slate-700 ring-1 ring-slate-200 transition-colors hover:bg-orange-50 hover:ring-brand-orange/40">
                        <span className="font-medium">{p.pricingName || p.name}</span>
                        {p.cardCode && <span className="text-slate-400">{p.cardCode}</span>}
                        {p.discount ? <span className="text-slate-400">{p.discount}% off</span> : null}
                        {p.intraRate != null && <span className="text-slate-400">· Intra ₹{p.intraRate}/kg</span>}
                        {p.isDefault && <span className="rounded bg-orange-50 px-1 text-[10px] font-semibold uppercase text-brand-orange-dark">Default</span>}
                        <Icon name="chevron" className="h-3 w-3 -rotate-90 text-slate-300" />
                      </button>
                      {byRegion.length > 0 && (
                        <div className="mt-1 text-[11px] text-slate-400">
                          Intra-city by region: {byRegion.map(([k, v]) => `${k} ₹${v}`).join(' · ')}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

// Pricing conditions isn't built yet — one feature tile shown faded under a big stamp.
function PricingSettingsPreview() {
  const items = [
    { icon: 'calculator', title: 'Pricing conditions', note: 'Choose when each additional charge gets applied, and which rate card applies by dates or trips.' },
  ]
  return (
    <div className="relative pt-2">
      <div className="pointer-events-none grid select-none gap-4 opacity-45" aria-hidden="true">
        {items.map((it) => (
          <div key={it.title} className={`p-6 ${card}`}>
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-brand-orange-dark">
              <Icon name={it.icon} className="h-6 w-6" />
            </span>
            <div className="mt-4 text-xl font-semibold text-slate-900">{it.title}</div>
            <div className="mt-1 max-w-sm text-sm text-slate-500">{it.note}</div>
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-14 flex justify-center">
        <span className="-rotate-6 rounded-2xl bg-white/85 px-8 py-2.5 text-5xl font-extrabold uppercase tracking-tight text-slate-700/80 shadow-soft ring-1 ring-slate-200">Coming soon</span>
      </div>
    </div>
  )
}

// Body of one Client Configuration tab. Driven entirely by CLIENT_CONFIG_TABS, so
// a tab or card added there shows up here — and in the onboarding review popup —
// without touching either screen.
export function ConfigTabBody({ tab, client, values, onChange, readOnly, canEdit, firstTime, diff, diffKind }) {
  return (
    <div className="space-y-4">
      {tab.id === 'consignor-consignee' ? (
        <ConsignorConsigneeTab client={client} canEdit={canEdit} />
      ) : tab.id === 'pricing-settings' ? (
        <>
          <RateCardsByMode client={client} canAdd={canEdit && client.status === 'active'} />
          <PricingSettingsPreview />
        </>
      ) : tab.cards.length === 0 ? (
        <div className={`p-6 text-sm text-slate-400 ${card}`}>Fields for this tab haven't been defined yet.</div>
      ) : (
        tab.cards.map((c) => (
          <ConfigCard key={c.title} title={c.title} icon={c.icon} fieldIds={c.fieldIds} othersFieldIds={c.othersFieldIds} layout={c.layout} columns={c.columns} rows={c.rows} values={values} onChange={onChange} readOnly={readOnly} clientId={client.id} yetToBuild={c.yetToBuild} comingSoon={c.comingSoon} firstTime={firstTime} diff={diff} diffKind={diffKind} />
        ))
      )}
    </div>
  )
}

function ClientConfigForm({ client, canEdit, initialTab }) {
  const { user } = useAuth()
  // A client still in approvals keeps its configuration on its own record (the
  // executive reviewed it at submit time); an active client's live values only
  // change when Sales Admin approves a "Configuration Changed" request.
  const isPending = client.status === 'pending'
  const [saved, setSaved] = useState(() => (isPending ? { ...defaultClientConfigValues(), ...(client.configValues ?? {}) } : getClientConfigValues(client.id)))
  const [req, setReq] = useState(() => (isPending ? null : pendingConfigChange(client.id)))
  const [decision, setDecision] = useState(() => (isPending || pendingConfigChange(client.id) ? null : lastConfigDecision(client.id)))
  const [values, setValues] = useState(() => (req ? req.to : saved))
  const locked = Boolean(req)
  // Client Edit Request: the client's onboarding details open for editing; submitting sends them into Client Approvals.
  const [editing, setEditing] = useState(false)
  const [, bumpEdit] = useState(0)
  const editReq = isPending ? null : pendingEditRequests(client.id)[0] ?? null
  const editDecision = isPending || editReq ? null : lastEditDecision(client.id)
  const [editDismissed, setEditDismissed] = useState(false)
  const [showWhy, setShowWhy] = useState(false)
  // Why an edit request can't be raised right now (null = it can).
  const editBlock = isPending
    ? `${client.name} is still in onboarding approval (${APPROVAL_STAGE_LABEL[client.approvalStage] ?? 'pending'}). Edit requests are for approved clients — until then, changes go through the approval flow itself.`
    : editReq
      ? 'An edit request for this client is already awaiting approval. Withdraw it or wait for the decision before raising another.'
      : locked
        ? 'A configuration change for this client is awaiting Sales Admin approval. Wait for the decision (or withdraw it) before raising an edit request.'
        : null
  const [activeTab, setActiveTab] = useState(CLIENT_CONFIG_TABS.some((t) => t.id === initialTab) ? initialTab : CLIENT_CONFIG_TABS[0].id)

  function handleChange(fieldId, value) {
    setValues((v) => ({ ...v, [fieldId]: value }))
  }

  function handleSave() {
    if (isPending) {
      const row = PENDING_CLIENTS_SEED.find((c) => c.id === client.id)
      if (row) row.configValues = values
      setSaved(values)
      return
    }
    const row = submitConfigChange(client, values, user?.name)
    setReq(row)
    setDecision(null)
  }

  function handleRevert() {
    setValues(saved)
  }

  function handleWithdraw() {
    withdrawConfigChange(req.id)
    setReq(null)
    setValues(saved)
  }

  const isDirty = !locked && JSON.stringify(values) !== JSON.stringify(saved)
  // An assigned series with a bad range can't be saved.
  const seriesInvalid = values['docket-series'] === DOCKET_SERIES_ASSIGNED && validateRanges(client.id, values['docket-series-ranges'] ?? [], clientName).some(Boolean)
  const currentTab = CLIENT_CONFIG_TABS.find((t) => t.id === activeTab) ?? CLIENT_CONFIG_TABS[0]

  return (
    <div className="space-y-4">
      {/* Client identity, save actions and section tabs live in one card. */}
      <div className={`overflow-hidden ${card}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <Avatar name={client.name} />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-semibold text-slate-900">{client.name}</span>
                {locked && <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${CONFIG_CHANGE_BADGE[CONFIG_CHANGE_STATUS.PENDING]}`}>{CONFIG_CHANGE_LABEL[CONFIG_CHANGE_STATUS.PENDING]}</span>}
              </div>
              <div className="text-[11px] tabular-nums text-slate-400">{clientCodeFor(client.id, (id) => groupById(id)?.name)}</div>
            </div>
          </div>
          {!editing && (
          <div className="flex flex-wrap items-center gap-3">
          {canEdit && !editing && (
            <button
              type="button"
              aria-disabled={Boolean(editBlock)}
              onClick={() => { if (editBlock) { setShowWhy((v) => !v); return } setEditing(true); setEditDismissed(false) }}
              className={`${btnSecondary} !py-2 ${editBlock ? 'opacity-50' : ''}`}
            >
              <Icon name="edit" className="h-4 w-4" />
              Client Edit Request
            </button>
          )}
          {canEdit && locked ? (
            <button type="button" onClick={handleWithdraw} className="text-sm font-medium text-slate-500 hover:text-slate-800">
              Withdraw request
            </button>
          ) : canEdit ? (
            <div className="flex items-center gap-3">
              {isDirty && <span className="text-xs font-medium text-amber-600">Unsaved changes</span>}
              <button type="button" onClick={handleRevert} disabled={!isDirty} className="text-sm font-medium text-slate-500 hover:text-slate-800 disabled:cursor-not-allowed disabled:opacity-40">
                Revert
              </button>
              <button type="button" onClick={handleSave} disabled={!isDirty || seriesInvalid} title={seriesInvalid ? 'Fix the docket series ranges first' : undefined} className={`${btnPrimary} !py-2 disabled:cursor-not-allowed disabled:opacity-40`}>
                {isPending ? 'Save' : 'Submit for approval'}
              </button>
            </div>
          ) : (
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500">View only</span>
          )}
          </div>
          )}
        </div>
        {!editing && (
        <div className="flex gap-6 overflow-x-auto border-t border-slate-100 px-5">
          {CLIENT_CONFIG_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`-mb-px shrink-0 whitespace-nowrap border-b-2 py-2.5 text-sm font-medium transition-colors ${
                tab.id === currentTab.id ? 'border-brand-orange text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
        )}
      </div>

      {locked && (
        <div className="flex gap-3 rounded-2xl bg-violet-50 p-4 ring-1 ring-violet-100">
          <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-violet-600" />
          <div className="text-sm text-violet-900">
            <span className="font-semibold">Configuration change requested — awaiting Sales Admin approval.</span> The live configuration stays as it is until then. Settings you changed:
            <div className="mt-2 flex flex-wrap gap-2">
              {req.changes.map((d) => (
                <span key={d.id} className="rounded-full bg-white px-2.5 py-1 text-xs text-slate-700 ring-1 ring-violet-100">
                  {d.label}: <span className="text-slate-400 line-through">{d.from}</span> → <span className="font-semibold text-slate-900">{d.to}</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
      {!locked && decision?.status === CONFIG_CHANGE_STATUS.REJECTED && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-rose-50 p-4 ring-1 ring-rose-100">
          <div className="text-sm text-rose-800">
            <span className="font-semibold">Sales Admin sent your last change back:</span> {decision.comment}
          </div>
          <button type="button" onClick={() => { setValues(decision.to); setDecision(null) }} className="text-sm font-medium text-rose-700 hover:underline">
            Reopen my changes
          </button>
        </div>
      )}

      {!editing && showWhy && editBlock && (
        <div className="flex items-start justify-between gap-3 rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-100">
          <div className="flex gap-3 text-sm text-amber-900">
            <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div><span className="font-semibold">Can't raise an edit request right now.</span> {editBlock}</div>
          </div>
          <button type="button" onClick={() => setShowWhy(false)} className="shrink-0 text-xs font-medium text-amber-700 hover:underline">Close</button>
        </div>
      )}
      {!editing && editReq && (
        <div className="space-y-3 rounded-2xl bg-violet-50 p-4 ring-1 ring-violet-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-violet-900">
              <span className={`mr-2 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${EDIT_STAGE_BADGE[editReq.stage]}`}>{EDIT_STAGE_LABEL[editReq.stage]}</span>
              {editReq.changes.length} change{editReq.changes.length === 1 ? '' : 's'} requested by {editReq.raisedBy} — the client record stays as it is until approved.
            </div>
            {canEdit && <button type="button" onClick={() => { withdrawEditRequest(editReq.id); bumpEdit((n) => n + 1) }} className="text-xs font-medium text-slate-500 hover:text-slate-800">Withdraw request</button>}
          </div>
          <EditRequestChanges changes={editReq.changes} />
        </div>
      )}
      {!editing && !editReq && editDecision && !editDismissed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-rose-50 p-4 ring-1 ring-rose-100">
          <div className="text-sm text-rose-800"><span className="font-semibold">Your edit request was sent back:</span> {editDecision.comment}</div>
          <button type="button" onClick={() => setEditDismissed(true)} className="text-xs font-medium text-rose-700 hover:underline">Dismiss</button>
        </div>
      )}

      {editing ? (
        <ClientEditRequestForm client={client} onCancel={() => setEditing(false)} onSubmitted={() => { setEditing(false); bumpEdit((n) => n + 1) }} />
      ) : (
        <ConfigTabBody tab={currentTab} client={client} values={values} onChange={handleChange} readOnly={!canEdit || locked} canEdit={canEdit} />
      )}
    </div>
  )
}

export default function ClientConfiguration() {
  const { hasFunction } = useAuth()
  const canEdit = hasFunction('client-configuration.manage')
  const [query, setQuery] = useState('')
  const [sortMode, setSortMode] = useState('recent')
  const [statusFilter, setStatusFilter] = useState([])
  // Deep link: ?client=<id>&tab=<tab id> opens that client's form on that tab (Docket Series "Assign").
  const [params] = useSearchParams()
  const [selectedClientId, setSelectedClientId] = useState(params.get('client'))

  // A client shows up here the moment KYC is submitted — not just once fully
  // Active — so Sales Admin can check/set its configuration while it's still
  // moving through Client Approvals, same "lands here right after KYC"
  // lifecycle point Yugal described. Pending rows sort ahead of Active ones
  // under Recents (they're definitionally the newest lifecycle event),
  // themselves in submission order; Active rows follow by real onboarded date.
  const roster = useMemo(
    () => [
      ...PENDING_CLIENTS_SEED.map((c) => ({ ...c, status: 'pending' })),
      ...ACTIVE_CLIENTS_SEED.map((c) => ({ ...c, status: 'active' })),
    ],
    [],
  )

  const q = query.trim().toLowerCase()
  // Last updated = when its configuration was last saved; until then, when the client record last moved (submitted / onboarded).
  const updatedOf = (c) => {
    const saved = getClientConfigUpdatedAt(c.id)
    if (saved) return { at: saved, label: new Date(saved).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }) }
    if (c.status === 'active') return { at: new Date(c.onboardedAt ?? 0).getTime(), label: c.onboardedOn }
    return { at: Date.now() - hoursAgo(c.submittedAt) * 36e5, label: c.submittedAt }
  }
  const statusKey = (c) => (c.status === 'active' ? (pendingConfigChange(c.id) ? 'config_changed' : 'active') : c.approvalStage)
  const statusOptions = [{ value: 'active', label: 'Active' }, { value: 'config_changed', label: 'Configuration Change Requested' }, ...Object.entries(APPROVAL_STAGE_LABEL).map(([value, label]) => ({ value, label }))]
  const filtered = roster.filter((c) => (c.name.toLowerCase().includes(q) || c.city.toLowerCase().includes(q)) && (statusFilter.length === 0 || statusFilter.includes(statusKey(c))))
  const sorted = [...filtered].sort((a, b) => {
    if (sortMode === 'az' || sortMode === 'alpha') return a.name.localeCompare(b.name)
    if (sortMode === 'za') return b.name.localeCompare(a.name)
    if (sortMode === 'updated') return updatedOf(b).at - updatedOf(a).at
    if (sortMode === 'oldest') return updatedOf(a).at - updatedOf(b).at
    if (a.status !== b.status) return a.status === 'pending' ? -1 : 1
    if (a.status === 'active') return new Date(b.onboardedAt ?? 0) - new Date(a.onboardedAt ?? 0)
    return 0
  })

  const selectedClient = roster.find((c) => c.id === selectedClientId) ?? null

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        {selectedClient ? (
          <button
            type="button"
            onClick={() => setSelectedClientId(null)}
            className="mb-2 inline-flex items-center gap-1.5 rounded-lg py-1 pr-2 text-xs font-medium text-slate-500 transition-colors hover:text-slate-900"
          >
            <Icon name="arrow-left" className="h-3.5 w-3.5" />
            Back to client list
          </button>
        ) : (
          <BackButton />
        )}
        <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Client Configuration</h1>
        <p className="mt-0.5 text-xs text-slate-500">Operational configuration for each client: booking, handling and pickup behavior.</p>
      </div>

      {selectedClient ? (
        <ClientConfigForm client={selectedClient} canEdit={canEdit} initialTab={params.get("tab")} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative max-w-sm flex-1">
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by client or city…"
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40"
              />
            </div>
            {statusFilter.length > 0 && (
              <button type="button" onClick={() => setStatusFilter([])} className="text-sm font-medium text-brand-orange-dark hover:underline">
                Clear filters
              </button>
            )}
          </div>

          <div className={`overflow-hidden ${card}`}>
            <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100">
                  <ColumnTh
                    label="Client Name"
                    kind="sort"
                    active={sortMode === 'az' || sortMode === 'za'}
                    panel={(close) => (
                      <SortPanel
                        value={sortMode}
                        onChange={setSortMode}
                        close={close}
                        options={[
                          { value: 'recent', label: 'Most recent' },
                          { value: 'az', label: 'Alphabetical A → Z' },
                          { value: 'za', label: 'Alphabetical Z → A' },
                        ]}
                      />
                    )}
                  />
                  <ColumnTh label="Status" active={statusFilter.length > 0} panel={() => <MultiSelectPanel options={statusOptions} values={statusFilter} onChange={setStatusFilter} />} />
                  <ColumnTh
                    label="Last Updated"
                    kind="sort"
                    active={sortMode === 'updated' || sortMode === 'oldest'}
                    panel={(close) => (
                      <SortPanel
                        value={sortMode}
                        onChange={setSortMode}
                        close={close}
                        options={[
                          { value: 'updated', label: 'Recently updated' },
                          { value: 'oldest', label: 'Earliest updated' },
                        ]}
                      />
                    )}
                  />
                  <th className={`${thCls} text-right`}>View / Edit</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((c) => (
                  <tr key={c.id} className={`${rowCls} cursor-pointer`} onClick={() => setSelectedClientId(c.id)}>
                    <td className={tdCls}>
                      <div className="flex items-center gap-2.5">
                        <Avatar name={c.name} size="sm" />
                        <div>
                          <div className="font-semibold text-slate-900">{c.name}</div>
                          <div className="text-[11px] tabular-nums text-slate-400">{clientCodeFor(c.id, (id) => groupById(id)?.name)}</div>
                        </div>
                      </div>
                    </td>
                    <td className={tdCls}>
                      {c.status === 'active' && pendingConfigChange(c.id) ? (
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${CONFIG_CHANGE_BADGE[CONFIG_CHANGE_STATUS.PENDING]}`}>{CONFIG_CHANGE_LABEL[CONFIG_CHANGE_STATUS.PENDING]}</span>
                      ) : c.status === 'active' ? (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-700">Active</span>
                      ) : (
                        <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${APPROVAL_STAGE_BADGE[c.approvalStage]}`}>
                          {APPROVAL_STAGE_LABEL[c.approvalStage]}
                        </span>
                      )}
                    </td>
                    <td className={`${tdCls} text-slate-500`}>{updatedOf(c).label}</td>
                    <td className={`${tdCls} text-right`}>
                      <span className="inline-flex items-center gap-1 text-sm font-medium text-brand-orange-dark">
                        {canEdit ? 'View / Edit' : 'View'}
                        <Icon name="chevron" className="h-3.5 w-3.5 -rotate-90" />
                      </span>
                    </td>
                  </tr>
                ))}
                {sorted.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-sm text-slate-400">
                      No clients match{query ? ` "${query}"` : ''}.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
