import BackButton from '../../components/BackButton.jsx'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Avatar from '../../components/Avatar.jsx'
import Icon from '../../components/Icon.jsx'
import { ColumnTh, SortPanel, MultiSelectPanel } from '../../components/ColumnMenu.jsx'
import { card, thCls, tdCls, rowCls } from '../../components/ui.js'
import { PARTNERS, PARTNER_TYPES } from '../../data/partners.js'
import { PARTNER_COLUMNS, PARTNER_COLUMN_GROUPS, DEFAULT_PARTNER_COLUMN_IDS, PARTNER_TABLE_ORDER } from '../../data/partnerColumns.js'
import ClientColumnPicker from '../../components/ClientColumnPicker.jsx'
import ClientCsvModal from '../../components/ClientCsvModal.jsx'

// Mirrors My Clients' own pagination (ActiveClients.jsx) — keeps the roster
// readable once it grows past what fits on one screen.
const PAGE_SIZE = 10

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

// Mirrors My Clients (ActiveClients.jsx) — same search, column-header
// filters/sort, pagination, and click-through to a detail page.
export default function MyPartners() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [sortMode, setSortMode] = useState('recent')
  const [partners] = useState(PARTNERS)
  const [page, setPage] = useState(1)
  const [types, setTypes] = useState([])
  const [cities, setCities] = useState([])
  const [statuses, setStatuses] = useState([])
  const [columnIds, setColumnIds] = useState(DEFAULT_PARTNER_COLUMN_IDS)
  const [showCsv, setShowCsv] = useState(false)

  // Search waits for typing to settle, same as a real search-as-you-type call.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), 300)
    return () => clearTimeout(t)
  }, [query])
  useEffect(() => setPage(1), [debouncedQuery, sortMode, types, cities, statuses])

  const typeOptions = useMemo(() => PARTNER_TYPES.filter((t) => partners.some((p) => p.type === t)).map((t) => ({ value: t, label: t })), [partners])
  const cityOptions = useMemo(
    () => [...new Set(partners.map((p) => p.city).filter(Boolean))].sort((a, b) => a.localeCompare(b)).map((c) => ({ value: c, label: c })),
    [partners],
  )
  const statusOptions = useMemo(() => [...new Set(partners.map((p) => p.status))].map((v) => ({ value: v, label: v })), [partners])
  const filtersActive = types.length > 0 || cities.length > 0 || statuses.length > 0

  const result = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase()
    const rows = partners
      .filter(
        (p) =>
          (!q || p.organisationName.toLowerCase().includes(q) || (p.city ?? '').toLowerCase().includes(q) || (p.pocName ?? '').toLowerCase().includes(q)) &&
          (types.length === 0 || types.includes(p.type)) &&
          (cities.length === 0 || cities.includes(p.city)) &&
          (statuses.length === 0 || statuses.includes(p.status)),
      )
      .sort((a, b) => {
        if (sortMode === 'az') return a.organisationName.localeCompare(b.organisationName)
        if (sortMode === 'za') return b.organisationName.localeCompare(a.organisationName)
        const d = new Date(b.onboardedAt ?? 0) - new Date(a.onboardedAt ?? 0)
        return sortMode === 'oldest' ? -d : d
      })
    return { rows: rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), total: rows.length }
  }, [partners, debouncedQuery, types, cities, statuses, sortMode, page])

  const shownCols = useMemo(() => PARTNER_TABLE_ORDER.filter((id) => columnIds.includes(id)).map((id) => PARTNER_COLUMNS.find((c) => c.id === id)), [columnIds])

  const headFor = (col) => {
    switch (col.id) {
      case 'partner':
        return (
        <ColumnTh key="partner"
          label="Partner"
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
        )
      case 'type':
        return (
        <ColumnTh key="type" label="Type" active={types.length > 0} panel={() => <MultiSelectPanel options={typeOptions} values={types} onChange={setTypes} />} />
        )
      case 'city':
        return (
        <ColumnTh key="city"
          label="City"
          active={cities.length > 0}
          panel={() => <MultiSelectPanel options={cityOptions} values={cities} onChange={setCities} searchable placeholder="Search city…" />}
        />
        )
      case 'status':
        return (
        <ColumnTh key="status" label="Status" active={statuses.length > 0} panel={() => <MultiSelectPanel options={statusOptions} values={statuses} onChange={setStatuses} />} />
        )
      case 'onboarded':
        return (
        <ColumnTh key="onboarded"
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
        )
      default:
        return <th key={col.id} className={`${thCls} whitespace-nowrap`}>{col.label}</th>
    }
  }

  const cellFor = (p, col) => {
    if (col.id === 'partner') {
      return (
        <td key="partner" className={tdCls}>
          <div className="flex items-center gap-2.5">
            <Avatar name={p.organisationName} size="sm" />
            <div>
              <div className="font-semibold text-slate-900">{p.organisationName}</div>
              <div className="text-[11px] tabular-nums text-slate-400">{p.id}</div>
            </div>
          </div>
        </td>
      )
    }
    if (col.id === 'poc') {
      return (
        <td key="poc" className={tdCls}>
          <div className="text-slate-800">{p.pocName || '—'}</div>
          <div className="text-[11px] tabular-nums text-slate-400">{p.pocPhone || '—'}</div>
        </td>
      )
    }
    if (col.id === 'status') {
      return (
        <td key="status" className={tdCls}>
          <span className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${p.status === 'Active' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>{p.status}</span>
        </td>
      )
    }
    return <td key={col.id} className={`${tdCls} whitespace-nowrap ${col.id === 'onboarded' ? 'text-slate-400' : ''}`}>{col.get(p) || '—'}</td>
  }

  const csvFilters = [
    debouncedQuery && `Search: "${debouncedQuery}"`,
    types.length > 0 && `Type: ${types.join(', ')}`,
    cities.length > 0 && `City: ${cities.join(', ')}`,
    statuses.length > 0 && `Status: ${statuses.join(', ')}`,
  ].filter(Boolean)

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <BackButton />
        <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">My Partners</h1>
        <p className="mt-0.5 text-xs text-slate-500">Roster of onboarded partners.</p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by partner, POC or city…"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40"
          />
        </div>
        {filtersActive && (
          <button type="button" onClick={() => { setTypes([]); setCities([]); setStatuses([]) }} className="text-sm font-medium text-brand-orange-dark hover:underline">
            Clear filters
          </button>
        )}
        <ClientColumnPicker value={columnIds} onChange={setColumnIds} columns={PARTNER_COLUMNS} groups={PARTNER_COLUMN_GROUPS} defaultIds={DEFAULT_PARTNER_COLUMN_IDS} />
        <button
          type="button"
          onClick={() => setShowCsv(true)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <Icon name="download" className="h-4 w-4" />
          Download CSV
        </button>
      </div>

      <div className={`overflow-hidden ${card}`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                {shownCols.map((col) => headFor(col))}
                <th className={thCls}></th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((p) => (
                <tr key={p.id} className={`${rowCls} cursor-pointer`} onClick={() => navigate(`/partner-module/my-partners/${p.id}`)}>
                  {shownCols.map((col) => cellFor(p, col))}
                  <td className={tdCls}>
                    <Icon name="chevron" className="h-4 w-4 -rotate-90 text-slate-400" />
                  </td>
                </tr>
              ))}
              {result.total === 0 && (
                <tr>
                  <td colSpan={shownCols.length + 1} className="px-6 py-8 text-center text-sm text-slate-400">
                    No partners match{query ? ` "${query}"` : ''}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={PAGE_SIZE} totalItems={result.total} onPageChange={setPage} />
      </div>
      {showCsv && <ClientCsvModal columnIds={columnIds} rowCount={result.total} filters={csvFilters} columns={PARTNER_COLUMNS} noun="partner" filePrefix="partner-list" onClose={() => setShowCsv(false)} />}
    </div>
  )
}
