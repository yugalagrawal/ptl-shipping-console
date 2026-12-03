import { useMemo, useState } from 'react'
import Avatar from './Avatar.jsx'
import Icon from './Icon.jsx'

// Create or edit a custom group: give it a name, tick the clients that belong in it.
export default function CustomGroupModal({ group, clients, takenNames, onSave, onDelete, onClose }) {
  const [name, setName] = useState(group?.name ?? '')
  const [ids, setIds] = useState(() => new Set(group?.clientIds ?? []))
  const [q, setQ] = useState('')

  const trimmed = name.trim()
  const duplicate = takenNames.some((n) => n.toLowerCase() === trimmed.toLowerCase())
  const canSave = trimmed && !duplicate && ids.size > 0

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return clients.filter((c) => !s || c.name.toLowerCase().includes(s) || c.city.toLowerCase().includes(s))
  }, [clients, q])

  const toggle = (id) => setIds((prev) => {
    const next = new Set(prev)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4" onClick={onClose}>
      <div className="flex max-h-[88vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl bg-white shadow-soft" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-slate-900">{group ? 'Edit collection' : 'New collection'}</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-5 py-4">
          <div>
            <label className="text-xs font-medium text-slate-500">Collection name</label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Diwali Sale Customers"
              className={`mt-1 w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40 ${duplicate ? 'border-rose-300' : 'border-slate-200'}`}
            />
            {duplicate && <p className="mt-1 text-xs text-rose-600">A collection or group with this name already exists.</p>}
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-500">Add clients</label>
              <span className="text-xs text-slate-500">{ids.size} selected</span>
            </div>
            <div className="relative mt-1">
              <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search by client or city…"
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40"
              />
            </div>
            <div className="mt-2 max-h-72 overflow-y-auto rounded-xl ring-1 ring-slate-200">
              {shown.map((c) => {
                const on = ids.has(c.id)
                return (
                  <button key={c.id} type="button" onClick={() => toggle(c.id)} className="flex w-full items-center gap-3 border-b border-slate-100 px-3 py-2 text-left last:border-b-0 hover:bg-slate-50">
                    <span className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] ${on ? 'border-brand-orange bg-brand-orange text-white' : 'border-slate-300'}`}>{on ? '✓' : ''}</span>
                    <Avatar name={c.name} size="sm" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-slate-900">{c.name}</span>
                      <span className="block text-[11px] text-slate-400">{c.city}, {c.state}</span>
                    </span>
                  </button>
                )
              })}
              {shown.length === 0 && <div className="px-3 py-6 text-center text-sm text-slate-400">No clients match.</div>}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-5 py-3">
          {group ? (
            <button type="button" onClick={onDelete} className="text-sm font-medium text-rose-600 hover:underline">Delete collection</button>
          ) : <span />}
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="button" disabled={!canSave} onClick={() => onSave(trimmed, [...ids])}
              className="rounded-xl bg-brand-orange px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-orange-dark disabled:cursor-not-allowed disabled:opacity-40">
              Save collection
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
