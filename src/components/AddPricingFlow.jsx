import { useState } from 'react'
import { ModeSelect } from './ModeSelect.jsx'
import PricingSourceArt from './PricingSourceArt.jsx'
import ClientRateCardFlow from './ClientRateCardFlow.jsx'
import ClientRegionFlow from './ClientRegionFlow.jsx'
import ClientTemplateFlow from './ClientTemplateFlow.jsx'
import { btnPrimary, btnSecondary } from './ui.js'
import { RATE_CARDS, computeRateCardGrid } from '../data/standardRateCards.js'
import { buildStandardRegionsFromSheet, REGIONS as GEO_REGIONS } from '../data/geoMaster.js'
import { freshRegionId, cloneRegionTemplate } from '../data/regionMapping.js'
import { RATE_CARD_TYPE_GROUPS } from '../data/rateCards.js'

// "Add pricing" for a client that is already active (Client Configuration >
// Pricing Settings). Same two steps as onboarding's Add Rate Card (1. name, type, modes,
// intra-city, description; 2. source) and then the rates — and
// hands back one pricing summary; the caller turns it into an approval request.
const REGION_NAMES = GEO_REGIONS.map((r) => r.name)
const SOURCES = [
  { key: 'rate-cards', title: 'Pick from Standard Rate Cards', text: 'Pick a standard rate card, then add a discount or change cell prices if needed.', tag: 'Most common' },
  { key: 'standard-regions', title: 'Start with Standard Regions', text: 'Start with 13 standard regions, edit as needed, then enter your grid prices.', tag: 'Editable regions' },
  { key: 'templates', title: 'Saved Templates', text: 'Reuse a region template saved by you or your team, then price its grid.', tag: 'Reusable regions' },
  { key: 'scratch', title: 'Start from Scratch', text: 'Build your own regions from the ground up, then set every price yourself.', tag: 'Fully custom deals' },
]

export default function AddPricingFlow({ open, onClose, client, existingNames, onSubmit }) {
  const [stage, setStage] = useState('name') // 'name' | 'source' | '' while a rate flow is open
  const [nameDraft, setNameDraft] = useState('')
  const [name, setName] = useState('')
  const [modes, setModes] = useState([])
  const [rcType, setRcType] = useState('')
  const [rcTypeOther, setRcTypeOther] = useState('')
  const [intraChoice, setIntraChoice] = useState('yes') // 'yes' | 'no'
  const [description, setDescription] = useState('')
  const [source, setSource] = useState('')
  const [rateCardStep, setRateCardStep] = useState('')
  const [rateCardPreselect, setRateCardPreselect] = useState('')
  const [templatePicking, setTemplatePicking] = useState(false)
  const [regionStep, setRegionStep] = useState('')
  const [regions, setRegions] = useState([])
  const [overrides, setOverrides] = useState({})
  const [defaultRate, setDefaultRate] = useState('')
  const [intraRate, setIntraRate] = useState('')
  const [intraByRegion, setIntraByRegion] = useState({})

  const typeValue = rcType === 'Other' ? rcTypeOther.trim() : rcType
  const trimmed = nameDraft.trim()
  const nameError = trimmed && existingNames.some((n) => n.trim().toLowerCase() === trimmed.toLowerCase()) ? 'This client already has a rate card with this name.' : ''

  function finish(pricing) {
    onSubmit({ name, modes, type: typeValue, description: description.trim(), ...pricing })
    setRateCardStep('')
    setRegionStep('')
    setTemplatePicking(false)
    reset()
    onClose()
  }
  function reset() {
    setStage('name')
    setNameDraft('')
    setName('')
    setModes([])
    setRcType('')
    setRcTypeOther('')
    setIntraChoice('yes')
    setDescription('')
    setSource('')
    setRegions([])
    setOverrides({})
    setDefaultRate('')
    setIntraRate('')
    setIntraByRegion({})
  }
  function cancel() {
    reset()
    onClose()
  }

  function goSource() {
    setStage('')
    if (source === 'rate-cards') {
      setRateCardPreselect('')
      setRateCardStep('pick')
    }
    if (source === 'templates') setTemplatePicking(true)
    if (source === 'scratch') {
      setRegions([])
      setOverrides({})
      setDefaultRate('')
      setIntraRate(intraChoice === 'no' ? null : '')
      setIntraByRegion({})
      setRegionStep('map')
    }
    if (source === 'standard-regions') {
      setRegions(buildStandardRegionsFromSheet(freshRegionId))
      setOverrides({})
      setDefaultRate('')
      setIntraRate(intraChoice === 'no' ? null : String(RATE_CARDS.find((c) => c.code === 'LBS001')?.intraRate ?? ''))
      setIntraByRegion({})
      setRegionStep('map')
    }
  }

  if (!open) return null

  return (
    <>
      {stage === 'name' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 p-4" onClick={cancel}>
          <div className="w-full max-w-md rounded-2xl bg-white shadow-soft" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-3.5">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Add Rate Card</h3>
                <p className="mt-0.5 text-xs text-slate-500">Step 1 of 2 · Basic details</p>
              </div>
              <button type="button" onClick={cancel} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close">×</button>
            </div>
            <div className="space-y-3.5 p-4">
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-slate-600">
                  Name <span className="text-brand-orange-dark">*</span>
                </span>
                <input
                  type="text"
                  autoFocus
                  maxLength={60}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  placeholder="e.g. Pharma lanes"
                  className={`w-full rounded-lg border bg-slate-50/60 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline focus:outline-2 ${nameError ? 'border-rose-300 focus:outline-rose-300' : 'border-slate-200 focus:outline-brand-orange/40'}`}
                />
                {nameError && <p className="mt-1 text-xs font-medium text-rose-500">{nameError}</p>}
              </label>
              <div>
                <span className="mb-1 block text-xs font-medium text-slate-600">
                  Type <span className="text-brand-orange-dark">*</span>
                </span>
                <div className="flex gap-2">
                  <select
                    value={rcType}
                    onChange={(e) => setRcType(e.target.value)}
                    className={`min-w-0 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm focus:bg-white focus:outline focus:outline-2 focus:outline-brand-orange/40 ${rcType === 'Other' ? 'w-44 shrink-0' : 'w-full'} ${rcType ? 'text-slate-800' : 'text-slate-400'}`}
                  >
                    <option value="">Select type</option>
                    <option value="General">General</option>
                    {RATE_CARD_TYPE_GROUPS.map((g) => (
                      <optgroup key={g.label} label={g.label}>
                        {g.types.map((t) => <option key={t} value={t}>{t}</option>)}
                      </optgroup>
                    ))}
                    <option value="Other">Other</option>
                  </select>
                  {rcType === 'Other' && (
                    <input
                      type="text"
                      autoFocus
                      value={rcTypeOther}
                      onChange={(e) => setRcTypeOther(e.target.value.slice(0, 30))}
                      placeholder="Write the type"
                      className="min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline focus:outline-2 focus:outline-brand-orange/40"
                    />
                  )}
                </div>
              </div>
              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-600">
                  Modes <span className="text-brand-orange-dark">*</span>
                </span>
                <ModeSelect value={modes} onChange={setModes} />
                <p className="mt-1.5 text-xs text-slate-400">Pick every transport mode this rate card applies to.</p>
              </div>
              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-600">Intra-city rate</span>
                <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-sm font-medium">
                  {[['Yes', 'yes'], ['No', 'no']].map(([l, v]) => (
                    <button key={v} type="button" onClick={() => setIntraChoice(v)} className={`rounded-md px-5 py-1.5 ${intraChoice === v ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}>{l}</button>
                  ))}
                </div>
                <p className="mt-1.5 text-xs text-slate-400">Applies when pickup and delivery are in the same city.</p>
              </div>
              <label className="block">
                <span className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600">
                  <span>Description</span>
                  <span className="font-normal text-slate-400">{description.length}/120</span>
                </span>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value.slice(0, 120))}
                  placeholder="Who this card is for"
                  className="w-full resize-none rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline focus:outline-2 focus:outline-brand-orange/40"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">
              <button type="button" onClick={cancel} className="rounded-xl px-4 py-2 text-sm font-medium text-slate-500 hover:bg-slate-100">Cancel</button>
              <button
                type="button"
                disabled={!(trimmed && !nameError && typeValue && modes.length > 0)}
                onClick={() => { setName(trimmed); setStage('source') }}
                className="rounded-xl bg-brand-orange px-5 py-2 text-sm font-medium text-white shadow-soft hover:bg-brand-orange-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {stage === 'source' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 p-4" onClick={cancel}>
          <div className="w-full max-w-xl rounded-2xl bg-white shadow-soft" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-3.5">
              <div>
                <h3 className="text-base font-semibold text-slate-900">Add Rate Card</h3>
                <p className="mt-0.5 text-xs text-slate-500">Step 2 of 2 · How do you want to set this client's regions and rates?</p>
              </div>
              <button type="button" onClick={cancel} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close">×</button>
            </div>
            <div className="grid gap-3 p-5 sm:grid-cols-2">
              {SOURCES.map((o) => (
                <button
                  key={o.key}
                  type="button"
                  onClick={() => setSource(o.key)}
                  className={`flex flex-col gap-2 rounded-2xl border bg-white p-3.5 text-left transition-colors ${source === o.key ? 'border-brand-orange ring-1 ring-brand-orange/40' : 'border-slate-200/80 hover:border-brand-orange/40'}`}
                >
                  <span className="flex h-[68px] items-center justify-center rounded-xl bg-slate-50 px-2"><PricingSourceArt kind={o.key} /></span>
                  <span className="text-sm font-semibold text-slate-800">{o.title}</span>
                  <span className="text-xs leading-relaxed text-slate-500">{o.text}</span>
                  <span className={`w-fit rounded-md px-2 py-0.5 text-[11px] font-medium ${o.key === 'rate-cards' ? 'bg-brand-orange/10 text-brand-orange-dark' : 'bg-slate-100 text-slate-500'}`}>{o.tag}</span>
                </button>
              ))}
            </div>
            <div className="flex justify-between border-t border-slate-100 px-5 py-3">
              <button type="button" onClick={() => setStage('name')} className={btnSecondary}>Back</button>
              <button type="button" disabled={!source} onClick={goSource} className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-50`}>
                Continue
              </button>
            </div>
          </div>
        </div>
      )}

      <ClientTemplateFlow
        open={templatePicking}
        onClose={cancel}
        onBack={() => { setTemplatePicking(false); setStage('source') }}
        onPick={(templateId) => {
          const cloned = cloneRegionTemplate(templateId)
          if (!cloned) return
          setRegions(cloned.regions)
          setOverrides(cloned.overrides)
          setDefaultRate(cloned.defaultRate)
          setIntraRate(intraChoice === 'no' ? null : '')
          setIntraByRegion({})
          setTemplatePicking(false)
          setRegionStep('rates')
        }}
      />

      <ClientRateCardFlow
        modes={modes}
        onModesChange={setModes}
        tier={client.tier}
        preselectCode={rateCardPreselect}
        step={rateCardStep}
        setStep={(v) => { setRateCardStep(v); if (!v && !stage && !regionStep) cancel() }}
        initial={null}
        onBackToSources={() => { setRateCardStep(''); setStage('source') }}
        onSave={({ card, discount, edits, intraRate: ir, intraByRegion: ibr }) =>
          finish({
            source: 'rate-card',
            cardCode: card.code,
            discount,
            intraRate: ir ?? null,
            intraByRegion: ibr ?? {},
            regionNames: REGION_NAMES,
            grid: computeRateCardGrid(card, discount, edits),
          })
        }
      />

      <ClientRegionFlow
        modes={modes}
        onModesChange={setModes}
        step={regionStep}
        setStep={(v) => { setRegionStep(v); if (!v && !stage && !rateCardStep) cancel() }}
        name={name}
        regions={regions}
        setRegions={setRegions}
        overrides={overrides}
        setOverrides={setOverrides}
        defaultRate={defaultRate}
        setDefaultRate={setDefaultRate}
        intraRate={intraRate}
        setIntraRate={setIntraRate}
        intraByRegion={intraByRegion}
        setIntraByRegion={setIntraByRegion}
        onUseRateCard={() => { setRegionStep(''); setRateCardPreselect('LBS001'); setRateCardStep('pick') }}
        onSavePricing={() => {
          const names = regions.map((r) => r.name)
          const dflt = Number(defaultRate) > 0 ? Number(defaultRate) : null
          const grid = regions.map((o) =>
            regions.map((d) => {
              const v = overrides[`${o.id}|${d.id}`]
              return v !== undefined && v !== '' ? Number(v) : dflt
            }),
          )
          finish({
            source: source === 'scratch' ? 'scratch' : source === 'templates' ? 'template' : 'standard-regions',
            cardCode: '',
            discount: 0,
            intraRate: intraRate === null || intraRate === '' ? null : Number(intraRate),
            intraByRegion: intraRate === null ? {} : Object.fromEntries(Object.entries(intraByRegion).filter(([, v]) => v !== '').map(([k, v]) => [k, Number(v)])),
            regionNames: names,
            grid,
            regions: regions.map((r) => ({ name: r.name, cities: r.cities })),
          })
        }}
      />
    </>
  )
}
