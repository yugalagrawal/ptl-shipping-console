import BackButton from '../../components/BackButton.jsx'
import { Fragment, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Avatar from '../../components/Avatar.jsx'
import Icon from '../../components/Icon.jsx'
import { ColumnTh, SortPanel, MultiSelectPanel, RangePanel } from '../../components/ColumnMenu.jsx'
import { card, thCls, tdCls, rowCls } from '../../components/ui.js'
import { TIER_BADGE } from '../../data/pricing.js'
import { CUSTOMER_GROUPS } from '../../data/groups.js'
import { ACTIVE_CLIENTS_SEED, clientCodeFor } from '../../data/clients.js'

// Keeps both the Active Client List and Client Groups tables readable once
// the roster grows well past what fits on one screen — same idea as the
// legacy Softpal customer/customer-group screens (row-count footer + prev/next).
const PAGE_SIZE = 10
// Column template shared by the expanded group's header and client rows.
const GROUP_COLS = 'sm:grid-cols-[minmax(0,2fr)_88px_minmax(0,1.6fr)_104px_16px]'

function Pagination({ page, pageSize, totalItems, onPageChange }) {
  if (totalItems === 0) return null
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, totalItems)
  return (
    <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
      <span>
        {from}–{to} of {totalItems}
      </span>
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <Icon name="chevron" className="h-3.5 w-3.5 rotate-90" />
        </button>
        <span className="px-1 tabular-nums">
          {page} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= totalPages}
          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent"
        >
          <Icon name="chevron" className="h-3.5 w-3.5 -rotate-90" />
        </button>
      </div>
    </div>
  )
}

// A client row's 4 fields, reused by both the Active Client List table and
// each expanded Client Group's roster — same subset either way, since Client
// Groups is meant to look "like Active Client List" per how it was asked for.
function ClientRowFields({ client }) {
  return (
    <>
      <td className={tdCls}>
        <div className="flex items-center gap-2.5">
          <Avatar name={client.name} size="sm" />
          <div>
            <div className="font-semibold text-slate-900">{client.name}</div>
            {client.quick ? (
              <span className="mt-0.5 inline-block rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Quick onboarded · {client.quickStatus}</span>
            ) : (
              <div className="text-[11px] tabular-nums text-slate-400">{clientCodeFor(client.id, (id) => CUSTOMER_GROUPS.find((g) => g.id === id)?.name)}</div>
            )}
          </div>
        </div>
      </td>
      <td className={tdCls}>
        <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${TIER_BADGE[client.tier] ?? 'bg-slate-100 text-slate-600'}`}>
          {client.tier}
        </span>
      </td>
      <td className={tdCls}>
        {client.city}, {client.state}
      </td>
      <td className={`${tdCls} tabular-nums`}>{client.creditLimit}</td>
    </>
  )
}

// Preview of the upcoming Custom Groups feature: pick clients, name the group, save.
// Everything is faded and inert — it only shows what the feature will look like.
const SAMPLE_GROUPS = [
  { name: 'Diwali Sale Customers', count: 12 },
  { name: 'High Value Q4', count: 8 },
  { name: 'Bad Customers', count: 3 },
]

function CustomGroupsPreview({ clients, onClose }) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 p-4" onClick={onClose}>
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-soft" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <h3 className="text-sm font-semibold text-slate-900">Custom Groups</h3>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Coming soon</span>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>
        <div className="border-b border-slate-100 bg-slate-50 px-5 py-2 text-xs text-slate-500">
          Preview only — soon you'll pick clients and save them as your own groups. Nothing here is saved yet.
        </div>

        <div className="relative flex min-h-0 flex-1">
        <div className="pointer-events-none flex min-h-0 flex-1 select-none opacity-50" aria-hidden="true">
          <div className="hidden w-56 shrink-0 border-r border-slate-100 p-3 sm:block">
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Your groups</span>
              <span className="text-xs font-medium text-brand-orange-dark">+ New</span>
            </div>
            <div className="space-y-1">
              {SAMPLE_GROUPS.map((g, i) => (
                <div key={g.name} className={`rounded-lg px-3 py-2 ${i === 0 ? 'bg-orange-50' : ''}`}>
                  <div className="text-sm font-medium text-slate-800">{g.name}</div>
                  <div className="text-[11px] text-slate-400">{g.count} clients</div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex min-w-0 flex-1 flex-col p-4">
            <label className="text-xs text-slate-400">Group name</label>
            <div className="mt-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800">Diwali Sale Customers</div>

            <label className="mt-4 text-xs text-slate-400">Add clients</label>
            <div className="mt-1 flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-400">
              <Icon name="search" className="h-4 w-4" />
              Search clients…
            </div>

            <div className="mt-2 min-h-0 flex-1 overflow-hidden rounded-xl ring-1 ring-slate-200">
              {clients.slice(0, 6).map((c, i) => (
                <div key={c.id} className="flex items-center gap-3 border-b border-slate-100 px-3 py-2 last:border-b-0">
                  <span className={`flex h-4 w-4 items-center justify-center rounded border text-[10px] ${i < 3 ? 'border-brand-orange bg-brand-orange text-white' : 'border-slate-300'}`}>{i < 3 ? '✓' : ''}</span>
                  <Avatar name={c.name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-slate-900">{c.name}</div>
                    <div className="text-[11px] text-slate-400">{c.city}, {c.state}</div>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${TIER_BADGE[c.tier] ?? 'bg-slate-100 text-slate-600'}`}>{c.tier}</span>
                </div>
              ))}
            </div>

            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-slate-500">3 clients selected</span>
              <span className="rounded-xl bg-brand-orange px-4 py-2 text-sm font-medium text-white">Save group</span>
            </div>
          </div>
        </div>
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="-rotate-6 rounded-2xl bg-white/80 px-8 py-3 text-5xl font-extrabold uppercase tracking-tight text-slate-700/80 shadow-soft ring-1 ring-slate-200 backdrop-blur-[1px]">
            Coming soon
          </span>
        </div>
        </div>
      </div>
    </div>
  )
}

export default function ActiveClients() {
  const navigate = useNavigate()
  const [tab, setTab] = useState('active')
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [sortMode, setSortMode] = useState('recent')
  const [active] = useState(ACTIVE_CLIENTS_SEED)
  const [activePage, setActivePage] = useState(1)
  const [groupsPage, setGroupsPage] = useState(1)
  const [groupQuery, setGroupQuery] = useState('')
  const [expandedGroupId, setExpandedGroupId] = useState(null)

  // Search box only updates `query` on every keystroke — the actual "request"
  // waits for typing to settle, same as a real search-as-you-type API call would.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 300)
    return () => clearTimeout(t)
  }, [query])

  // Any change to what's being asked for should land back on page 1.
  useEffect(() => {
    setActivePage(1)
  }, [debouncedQuery, sortMode])

  // Column filters (all multi-select / range) — nothing set = no filter.
  const [tiers, setTiers] = useState([])
  const [locations, setLocations] = useState([])
  const [credit, setCredit] = useState({ min: '', max: '' })
  useEffect(() => setActivePage(1), [tiers, locations, credit])

  const creditOf = (c) => Number(String(c.creditLimit).replace(/[^0-9]/g, '')) || 0
  const locationOf = (c) => `${c.city}, ${c.state}`
  const tierOptions = useMemo(() => ['Platinum', 'Gold', 'Silver', 'Bronze'].filter((t) => active.some((c) => c.tier === t)).map((t) => ({ value: t, label: t })), [active])
  const locationOptions = useMemo(
    () => [...new Set(active.map(locationOf))].sort((a, b) => a.localeCompare(b)).map((l) => ({ value: l, label: l })),
    [active],
  )
  const filtersActive = tiers.length > 0 || locations.length > 0 || credit.min !== '' || credit.max !== ''

  const activeResult = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase()
    const min = credit.min === '' ? -Infinity : Number(credit.min)
    const max = credit.max === '' ? Infinity : Number(credit.max)
    const rows = active
      .filter(
        (c) =>
          (!q || c.name.toLowerCase().includes(q) || c.city.toLowerCase().includes(q)) &&
          (tiers.length === 0 || tiers.includes(c.tier)) &&
          (locations.length === 0 || locations.includes(locationOf(c))) &&
          creditOf(c) >= min &&
          creditOf(c) <= max,
      )
      .sort((a, b) => {
        if (sortMode === 'az') return a.name.localeCompare(b.name)
        if (sortMode === 'za') return b.name.localeCompare(a.name)
        const d = new Date(b.onboardedAt ?? 0) - new Date(a.onboardedAt ?? 0)
        return sortMode === 'oldest' ? -d : d
      })
    return { rows: rows.slice((activePage - 1) * PAGE_SIZE, activePage * PAGE_SIZE), total: rows.length }
  }, [active, debouncedQuery, tiers, locations, credit, sortMode, activePage])
  const isLoadingActive = false

  // One row per Customer Group, carrying whichever active/pending clients
  // were onboarded under it — a group with no clients yet still shows up
  // (e.g. a group created ahead of time), just with an empty roster. Expanding
  // a group lists its ACTIVE clients only (pending ones live in Client
  // Approvals, not here) — pending is still surfaced as a small count badge.
  const [groupSort, setGroupSort] = useState('default')
  const [showCustomGroups, setShowCustomGroups] = useState(false)
  const [groupCount, setGroupCount] = useState({ min: '', max: '' })
  useEffect(() => setGroupsPage(1), [groupCount, groupSort])
  const groupRows = useMemo(() => {
    const q = groupQuery.trim().toLowerCase()
    const min = groupCount.min === '' ? -Infinity : Number(groupCount.min)
    const max = groupCount.max === '' ? Infinity : Number(groupCount.max)
    const rows = CUSTOMER_GROUPS.filter((g) => !q || g.name.toLowerCase().includes(q) || g.id.toLowerCase().includes(q))
      .map((g) => {
        const activeClients = active.filter((c) => c.groupId === g.id)
        // A group's "last updated" = when its most recent client was onboarded.
        const latest = [...activeClients].sort((a, b) => new Date(b.onboardedAt ?? 0) - new Date(a.onboardedAt ?? 0))[0]
        return { group: g, activeClients, updatedAt: latest ? new Date(latest.onboardedAt ?? 0).getTime() : 0, updatedLabel: latest?.onboardedOn ?? '' }
      })
      .filter((r) => r.activeClients.length >= min && r.activeClients.length <= max)
    if (groupSort === 'az') rows.sort((a, b) => a.group.name.localeCompare(b.group.name))
    else if (groupSort === 'za') rows.sort((a, b) => b.group.name.localeCompare(a.group.name))
    else if (groupSort === 'most') rows.sort((a, b) => b.activeClients.length - a.activeClients.length)
    else if (groupSort === 'least') rows.sort((a, b) => a.activeClients.length - b.activeClients.length)
    else if (groupSort === 'recent') rows.sort((a, b) => b.updatedAt - a.updatedAt)
    else if (groupSort === 'oldest') rows.sort((a, b) => (a.updatedAt || Infinity) - (b.updatedAt || Infinity))
    return rows
  }, [active, groupQuery, groupSort, groupCount])
  const pagedGroups = groupRows.slice((groupsPage - 1) * PAGE_SIZE, groupsPage * PAGE_SIZE)

  function handleGroupSearchChange(value) {
    setGroupQuery(value)
    setGroupsPage(1)
  }

  function openClient(clientId) {
    navigate(`/client-module/active-clients/${clientId}`)
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <BackButton />
        <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">My Clients</h1>
        <p className="mt-0.5 text-xs text-slate-500">Roster of activated clients ready to book against.</p>
      </div>

      <div className="flex gap-2 rounded-xl bg-slate-100 p-1 text-sm sm:w-fit">
        <button
          type="button"
          onClick={() => setTab('active')}
          className={`rounded-lg px-4 py-2 font-medium transition-colors ${tab === 'active' ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500 hover:text-slate-700'}`}
        >
          Active Client List <span className="text-slate-400">({active.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('groups')}
          className={`rounded-lg px-4 py-2 font-medium transition-colors ${tab === 'groups' ? 'bg-white text-slate-900 shadow-soft' : 'text-slate-500 hover:text-slate-700'}`}
        >
          Client Groups <span className="text-slate-400">({CUSTOMER_GROUPS.length})</span>
        </button>
      </div>

      {tab === 'active' && (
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
            {filtersActive && (
              <button type="button" onClick={() => { setTiers([]); setLocations([]); setCredit({ min: '', max: '' }) }} className="text-sm font-medium text-brand-orange-dark hover:underline">
                Clear filters
              </button>
            )}
            <button
              type="button"
              disabled
              title="Choose which client details to show as columns — coming soon (GSTIN, PAN, POC names, contract dates, and more)"
              className="ml-auto inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-400 opacity-60"
            >
              <Icon name="grid" className="h-4 w-4" />
              Select columns
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Coming soon</span>
            </button>
            <button
              type="button"
              disabled
              title="Client details CSV export is coming soon"
              className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-400 opacity-60"
            >
              <Icon name="download" className="h-4 w-4" />
              Download CSV
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Coming soon</span>
            </button>
          </div>

          <div className={`overflow-hidden ${card}`}>
            <div className={`overflow-x-auto transition-opacity ${isLoadingActive ? 'opacity-50' : ''}`}>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <ColumnTh
                      label="Client"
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
                    <ColumnTh label="Tier" active={tiers.length > 0} panel={() => <MultiSelectPanel options={tierOptions} values={tiers} onChange={setTiers} />} />
                    <ColumnTh
                      label="Location"
                      active={locations.length > 0}
                      panel={() => <MultiSelectPanel options={locationOptions} values={locations} onChange={setLocations} searchable placeholder="Search city or state…" />}
                    />
                    <ColumnTh label="Credit limit" active={credit.min !== '' || credit.max !== ''} panel={() => <RangePanel min={credit.min} max={credit.max} onChange={setCredit} prefix="₹" />} />
                    <ColumnTh
                      label="Onboarded"
                      kind="sort"
                      active={sortMode === 'oldest'}
                      panel={(close) => (
                        <SortPanel
                          value={sortMode}
                          onChange={setSortMode}
                          close={close}
                          options={[
                            { value: 'recent', label: 'Recently onboarded' },
                            { value: 'oldest', label: 'Earliest onboarded' },
                          ]}
                        />
                      )}
                    />
                    <th className={thCls}></th>
                  </tr>
                </thead>
                <tbody>
                  {activeResult.rows.map((c) => (
                    <tr key={c.id} className={`${rowCls} cursor-pointer`} onClick={() => openClient(c.id)}>
                      <ClientRowFields client={c} />
                      <td className={`${tdCls} text-slate-400`}>{c.onboardedOn}</td>
                      <td className={tdCls}>
                        <Icon name="chevron" className="h-4 w-4 -rotate-90 text-slate-400" />
                      </td>
                    </tr>
                  ))}
                  {!isLoadingActive && activeResult.total === 0 && (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center text-sm text-slate-400">
                        No clients match{query ? ` "${query}"` : ''}.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination page={activePage} pageSize={PAGE_SIZE} totalItems={activeResult.total} onPageChange={setActivePage} />
          </div>
        </>
      )}

      {tab === 'groups' && (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative max-w-sm flex-1">
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={groupQuery}
                onChange={(e) => handleGroupSearchChange(e.target.value)}
                placeholder="Search by group name or ID…"
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40"
              />
            </div>
            {(groupCount.min !== '' || groupCount.max !== '' || groupSort !== 'default') && (
              <button type="button" onClick={() => { setGroupCount({ min: '', max: '' }); setGroupSort('default') }} className="text-sm font-medium text-brand-orange-dark hover:underline">
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowCustomGroups(true)}
              className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-500 transition-colors hover:bg-slate-50"
            >
              <Icon name="plus" className="h-4 w-4" />
              Custom Groups
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">Coming soon</span>
            </button>
          </div>

          <div className={`overflow-hidden ${card}`}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100">
                    <ColumnTh
                      label="Group"
                      kind="sort"
                      active={groupSort === 'az' || groupSort === 'za'}
                      panel={(close) => (
                        <SortPanel
                          value={groupSort}
                          onChange={setGroupSort}
                          close={close}
                          options={[
                            { value: 'default', label: 'Default order' },
                            { value: 'az', label: 'Alphabetical A → Z' },
                            { value: 'za', label: 'Alphabetical Z → A' },
                          ]}
                        />
                      )}
                    />
                    <ColumnTh
                      label="Active clients"
                      active={groupCount.min !== '' || groupCount.max !== '' || groupSort === 'most' || groupSort === 'least'}
                      panel={(close) => (
                        <>
                          <SortPanel
                            value={groupSort}
                            onChange={setGroupSort}
                            close={close}
                            options={[
                              { value: 'most', label: 'Most clients first' },
                              { value: 'least', label: 'Fewest clients first' },
                            ]}
                          />
                          <div className="mt-1 border-t border-slate-100 pt-1">
                            <div className="px-3 pt-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">Number of clients</div>
                            <RangePanel min={groupCount.min} max={groupCount.max} onChange={setGroupCount} />
                          </div>
                        </>
                      )}
                    />
                    <ColumnTh
                      label="Last updated on"
                      kind="sort"
                      active={groupSort === 'recent' || groupSort === 'oldest'}
                      panel={(close) => (
                        <SortPanel
                          value={groupSort}
                          onChange={setGroupSort}
                          close={close}
                          options={[
                            { value: 'recent', label: 'Recently updated' },
                            { value: 'oldest', label: 'Earliest updated' },
                          ]}
                        />
                      )}
                    />
                    <th className={thCls}></th>
                  </tr>
                </thead>
                <tbody>
                  {pagedGroups.map(({ group, activeClients, updatedLabel }) => {
                    const isOpen = expandedGroupId === group.id
                    return (
                      <Fragment key={group.id}>
                        <tr className={`${rowCls} cursor-pointer`} onClick={() => setExpandedGroupId(isOpen ? null : group.id)}>
                          <td className={tdCls}>
                            <div className="flex items-center gap-2.5">
                              <Avatar name={group.name} size="sm" />
                              <div>
                                <div className="font-semibold text-slate-900">{group.name}</div>
                                <div className="text-[11px] tabular-nums text-slate-400">{group.id}</div>
                              </div>
                            </div>
                          </td>
                          <td className={`${tdCls} tabular-nums`}>{activeClients.length}</td>
                          <td className={`${tdCls} text-slate-500`}>{updatedLabel || '—'}</td>
                          <td className={tdCls}>
                            <Icon name="chevron" className={`h-4 w-4 text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                          </td>
                        </tr>
                        {isOpen && (
                          <tr>
                            <td colSpan={4} className="border-t border-slate-100 bg-slate-50/50 px-6 py-3">
                              {activeClients.length === 0 ? (
                                <p className="text-sm text-slate-400">No active clients in this group yet.</p>
                              ) : (
                                <div className="divide-y divide-slate-100 rounded-lg bg-white ring-1 ring-slate-200">
                                  {activeClients.map((c) => (
                                    <button
                                      key={c.id}
                                      type="button"
                                      onClick={() => openClient(c.id)}
                                      className={`grid w-full items-center gap-x-4 px-3 py-2 text-left transition-colors first:rounded-t-lg last:rounded-b-lg hover:bg-slate-50 ${GROUP_COLS}`}
                                    >
                                      <span className="flex min-w-0 items-center gap-2.5">
                                        <Avatar name={c.name} size="sm" />
                                        <span className="min-w-0">
                                          <span className="block truncate text-sm font-semibold text-slate-900">{c.name}</span>
                                          <span className="block text-[11px] tabular-nums text-slate-400">{clientCodeFor(c.id, (id) => CUSTOMER_GROUPS.find((g) => g.id === id)?.name)}</span>
                                        </span>
                                      </span>
                                      <span>
                                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${TIER_BADGE[c.tier] ?? 'bg-slate-100 text-slate-600'}`}>{c.tier}</span>
                                      </span>
                                      <span className="truncate text-sm text-slate-600">{c.city}, {c.state}</span>
                                      <span className="text-right text-sm font-medium tabular-nums text-slate-800">{c.creditLimit}</span>
                                      <Icon name="chevron" className="hidden h-4 w-4 -rotate-90 text-slate-300 sm:block" />
                                    </button>
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })}
                  {pagedGroups.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-8 text-center text-sm text-slate-400">No groups match.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination page={groupsPage} pageSize={PAGE_SIZE} totalItems={groupRows.length} onPageChange={setGroupsPage} />
          </div>
        </>
      )}
      {showCustomGroups && <CustomGroupsPreview clients={active} onClose={() => setShowCustomGroups(false)} />}
    </div>
  )
}
