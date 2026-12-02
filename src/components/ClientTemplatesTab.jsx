import { useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import Icon from './Icon.jsx'
import { RegionMappingModal, Shell } from './ClientRegionFlow.jsx'
import PricingSourceArt from './PricingSourceArt.jsx'
import { REGION_TEMPLATES, addRegionTemplate, updateRegionTemplate, deleteRegionTemplate, freshRegionId } from '../data/regionMapping.js'
import { buildStandardRegionsFromSheet } from '../data/geoMaster.js'

// Client Pricing > Templates. Reusable region sets that sales picks from
// "Saved Templates" when adding pricing to a client. Rate cards use the
// Location Master regions (read-only); templates are editable.
const card = 'rounded-2xl bg-white shadow-soft ring-1 ring-slate-200/70'
const coverage = (t) => ({ cities: t.regions.reduce((n, r) => n + r.cities.length, 0), states: new Set(t.regions.flatMap((r) => r.cities.map((c) => c.state))).size })

export default function ClientTemplatesTab() {
  const { user } = useAuth()
  const [, setTick] = useState(0)
  const refresh = () => setTick((t) => t + 1)
  const [dialog, setDialog] = useState(null) // { step: 'name' | 'method', name, method }
  const [editing, setEditing] = useState(null) // { id|null, name, regions }
  const [attempted, setAttempted] = useState(false)
  const [confirmId, setConfirmId] = useState(null)
  const [q, setQ] = useState('')

  // Template names: letters, numbers and _ only. Spaces become _.
  const cleanName = (v) => v.replace(/\s+/g, '_').replace(/[^A-Za-z0-9_]/g, '').replace(/_{2,}/g, '_')
  const dName = dialog?.name ?? ''
  const taken = !!dName && REGION_TEMPLATES.some((t) => t.name.trim().toLowerCase() === dName.toLowerCase())

  function startEditing() {
    setEditing({ id: null, name: dialog.name, description: dialog.description.trim(), regions: dialog.method === 'standard-regions' ? buildStandardRegionsFromSheet(freshRegionId) : [] })
    setAttempted(false)
    setDialog(null)
  }
  function edit(t) {
    setEditing({ id: t.id, name: t.name, description: t.description ?? '', regions: JSON.parse(JSON.stringify(t.regions)) })
    setAttempted(false)
  }

  const regions = editing?.regions ?? []
  const emptyNames = regions.filter((r) => r.cities.length === 0).map((r) => r.name || 'Untitled region')
  const blankName = regions.some((r) => !r.name.trim())
  const dup = regions.map((r) => r.name.trim().toLowerCase()).filter((n, i, a) => n && a.indexOf(n) !== i)
  const error = !attempted
    ? ''
    : regions.length === 0
      ? 'Create at least one region.'
      : blankName
        ? 'Every region needs a name.'
        : dup.length
          ? 'Two regions share the same name. Give each region its own name.'
          : emptyNames.length
            ? `${emptyNames.join(', ')} ${emptyNames.length > 1 ? 'have' : 'has'} no states or cities. Add coverage or delete ${emptyNames.length > 1 ? 'them' : 'it'}.`
            : ''

  function save() {
    setAttempted(true)
    if (regions.length === 0 || blankName || dup.length || emptyNames.length) return
    const stamp = { updatedAt: new Date().toISOString().slice(0, 10), updatedBy: user?.name ?? 'Unknown' }
    if (editing.id) updateRegionTemplate(editing.id, { description: editing.description, regions, overrides: {}, defaultRate: '', ...stamp })
    else {
      const t = addRegionTemplate(editing.name)
      updateRegionTemplate(t.id, { description: editing.description, regions, overrides: {}, defaultRate: '', createdBy: stamp.updatedBy, ...stamp })
    }
    setEditing(null)
    setAttempted(false)
    refresh()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search region templates by name or description…" className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-700 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40" />
        </div>
        <button type="button" onClick={() => setDialog({ step: 'create', name: '', description: '', method: '' })} className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-orange px-3.5 py-2.5 text-sm font-medium text-white shadow-soft transition-colors hover:bg-brand-orange-dark">
          <Icon name="plus" className="h-4 w-4" />
          Create Region Template
        </button>
      </div>

      {(() => {
        const needle = q.trim().toLowerCase()
        const list = REGION_TEMPLATES.filter((t) => !needle || t.name.toLowerCase().includes(needle) || (t.description ?? '').toLowerCase().includes(needle))
        if (list.length === 0) {
          return (
            <div className={`flex flex-col items-center gap-2 px-4 py-14 text-center ${card}`}>
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <Icon name="route" className="h-5 w-5" />
              </span>
              <p className="text-sm font-medium text-slate-700">{REGION_TEMPLATES.length === 0 ? 'No templates yet' : `No template matches "${q.trim()}"`}</p>
              {REGION_TEMPLATES.length === 0 && <p className="text-xs text-slate-500">Create one, then start from scratch or from the standard regions.</p>}
            </div>
          )
        }
        return (
          <div className="space-y-3">
            {list.map((t) => {
              const cov = coverage(t)
              return (
                <div key={t.id} role="button" tabIndex={0} onClick={() => edit(t)} onKeyDown={(e) => e.key === 'Enter' && edit(t)} className={`flex cursor-pointer items-center gap-3.5 px-4 py-3 transition-colors hover:bg-slate-50/70 ${card}`}>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-sm font-semibold tabular-nums text-slate-500">{REGION_TEMPLATES.indexOf(t) + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[15px] font-semibold text-slate-900">{t.name}</p>
                    <p className="mt-0.5 truncate text-xs text-slate-500">{t.description || 'No description'}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <span className="whitespace-nowrap text-xs text-slate-500">
                      <b className="font-semibold tabular-nums text-slate-800">{t.regions.length}</b> {t.regions.length === 1 ? 'region' : 'regions'}
                      <span className="mx-1.5 text-slate-300">|</span>
                      <b className="font-semibold tabular-nums text-slate-800">{cov.states}</b> {cov.states === 1 ? 'state' : 'states'}
                      <span className="mx-1.5 text-slate-300">|</span>
                      <b className="font-semibold tabular-nums text-slate-800">{cov.cities.toLocaleString('en-IN')}</b> {cov.cities === 1 ? 'city' : 'cities'}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <button type="button" onClick={(e) => { e.stopPropagation(); edit(t) }} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-orange px-3 py-1.5 text-xs font-medium text-white shadow-soft hover:bg-brand-orange-dark">
                        <Icon name="edit" className="h-3.5 w-3.5" />
                        View &amp; Edit Region
                      </button>
                      <button type="button" onClick={(e) => { e.stopPropagation(); setConfirmId(t.id) }} title="Delete" className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                        <Icon name="trash" className="h-4 w-4" />
                      </button>
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )
      })()}

      {confirmId && (() => {
        const t = REGION_TEMPLATES.find((x) => x.id === confirmId)
        if (!t) return null
        return (
          <Shell wide="max-w-md" title="Delete this template?" onClose={() => setConfirmId(null)}>
            <div className="space-y-3 px-5 py-5">
              <p className="text-sm leading-relaxed text-slate-600">
                <span className="font-semibold text-slate-900">{t.name}</span> will be removed.
              </p>
              <div className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
                Created by <span className="font-semibold text-slate-700">{t.createdBy || 'LetsTransport'}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">
              <button type="button" onClick={() => setConfirmId(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Keep template</button>
              <button type="button" onClick={() => { deleteRegionTemplate(t.id); setConfirmId(null); refresh() }} className="rounded-xl bg-brand-orange px-5 py-2 text-sm font-medium text-white shadow-soft hover:bg-brand-orange-dark">Delete template</button>
            </div>
          </Shell>
        )
      })()}

      {dialog && (
        <Shell wide="max-w-xl" title="Create Region Template" onClose={() => setDialog(null)}>
          <div className="space-y-4 px-5 py-5">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                Name <span className="text-brand-orange-dark">*</span>
              </span>
              <input
                autoFocus
                type="text"
                value={dialog.name}
                onChange={(e) => setDialog({ ...dialog, name: cleanName(e.target.value) })}
                placeholder="e.g. North_1_Sales_Team"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline focus:outline-2 focus:outline-brand-orange/40"
              />
              {taken ? <span className="mt-1.5 block text-xs text-rose-600">A template with this name already exists. Use a different name.</span> : <span className="mt-1.5 block text-xs text-slate-400">Letters, numbers and _ only. Spaces become _.</span>}
            </label>
            <label className="block">
              <span className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600">
                <span>
                  Description
                </span>
                <span className="font-normal text-slate-400">{dialog.description.length}/120</span>
              </span>
              <textarea
                rows={2}
                value={dialog.description}
                onChange={(e) => setDialog({ ...dialog, description: e.target.value.slice(0, 120) })}
                placeholder="Who this template is for"
                className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline focus:outline-2 focus:outline-brand-orange/40"
              />
            </label>
            <div>
              <span className="mb-1.5 block text-xs font-medium text-slate-600">
                How do you want to start? <span className="text-brand-orange-dark">*</span>
              </span>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  { key: 'standard-regions', title: 'From Standard Regions', text: 'Start with 13 standard regions and edit them as needed.', tag: 'Quickest' },
                  { key: 'scratch', title: 'From Scratch', text: 'Build your own regions from the ground up.', tag: 'Fully custom' },
                ].map((o) => (
                  <button
                    key={o.key}
                    type="button"
                    onClick={() => setDialog({ ...dialog, method: o.key })}
                    className={`flex flex-col gap-2 rounded-2xl border bg-white p-3.5 text-left transition-colors ${dialog.method === o.key ? 'border-brand-orange ring-1 ring-brand-orange/40' : 'border-slate-200/80 hover:border-brand-orange/40'}`}
                  >
                    <span className="flex h-[72px] items-center justify-center rounded-xl bg-slate-50 px-2">
                      <PricingSourceArt kind={o.key} />
                    </span>
                    <span className="text-sm font-semibold text-slate-800">{o.title}</span>
                    <span className="text-xs leading-relaxed text-slate-500">{o.text}</span>
                    <span className={`w-fit rounded-md px-2 py-0.5 text-[11px] font-medium ${o.key === 'standard-regions' ? 'bg-brand-orange/10 text-brand-orange-dark' : 'bg-slate-100 text-slate-500'}`}>{o.tag}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">
            <button type="button" onClick={() => setDialog(null)} className="rounded-xl px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100">
              Cancel
            </button>
            <button type="button" disabled={!dialog.name || taken || !dialog.method} onClick={startEditing} className="rounded-xl bg-brand-orange px-5 py-2 text-sm font-medium text-white shadow-soft hover:bg-brand-orange-dark disabled:cursor-not-allowed disabled:opacity-50">
              Continue
            </button>
          </div>
        </Shell>
      )}

      {editing && (
        <RegionMappingModal
          name={editing.name}
          regions={editing.regions}
          setRegions={(u) => setEditing((e) => ({ ...e, regions: typeof u === 'function' ? u(e.regions) : u }))}
          error={error}
          onCancel={() => setEditing(null)}
          onSave={save}
        />
      )}
    </div>
  )
}
