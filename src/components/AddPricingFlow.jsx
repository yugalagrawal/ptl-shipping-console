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

// "Add pricing" for a client that is already active (Client Configuration >
// Pricing Settings). Same steps as onboarding — name, modes, source, rates — and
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

  const trimmed = nameDraft.trim()
  const nameError = trimmed && existingNames.some((n) => n.trim().toLowerCase() === trimmed.toLowerCase()) ? 'This client already has a pricing with this name.' : ''

  function finish(pricing) {
    onSubmit({ name, modes, ...pricing })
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
      setIntraRate('')
      setIntraByRegion({})
      setRegionStep('map')
    }
    if (source === 'standard-regions') {
      setRegions(buildStandardRegionsFromSheet(freshRegionId))
      setOverrides({})
      setDefaultRate('')
      setIntraRate(String(RATE_CARDS.find((c) => c.code === 'LBS001')?.intraRate ?? ''))
      setIntraByRegion({})
      setRegionStep('map')
    }
  }

  if (!open) return null

  return (
    <>
      {stage === 'name' && (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-900/40 p-4" onClick={cancel}>
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-soft" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-3.5">
              <h3 className="text-base font-semibold text-slate-900">Name this pricing</h3>
              <button type="button" onClick={cancel} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close">×</button>
            </div>
            <div className="px-5 py-4">
              <label className="block">
                <span className="mb-1.5 block text-xs font-medium text-slate-600">
                  Pricing name <span className="text-brand-orange-dark">*</span>
                </span>
                <input
                  type="text"
                  autoFocus
                  maxLength={60}
                  value={nameDraft}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && trimmed && !nameError) { setName(trimmed); setStage('source') } }}
                  placeholder="e.g. Pharma lanes"
                  className={`w-full rounded-xl border bg-white px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline focus:outline-2 ${nameError ? 'border-rose-300 focus:outline-rose-300' : 'border-slate-200 focus:border-brand-orange focus:outline-brand-orange/20'}`}
                />
                {nameError && <p className="mt-1 text-xs font-medium text-rose-500">{nameError}</p>}
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">
              <button type="button" onClick={cancel} className={btnSecondary}>Cancel</button>
              <button type="button" disabled={!trimmed || !!nameError} onClick={() => { setName(trimmed); setStage('source') }} className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-50`}>
                Continue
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
                <h3 className="text-base font-semibold text-slate-900">Add pricing · {name}</h3>
                <p className="mt-0.5 text-xs text-slate-500">How do you want to set this pricing's regions and rates?</p>
              </div>
              <button type="button" onClick={cancel} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close">×</button>
            </div>
            <div className="border-b border-slate-100 px-5 py-3">
              <span className="mb-1.5 block text-xs font-medium text-slate-600">
                Modes <span className="text-brand-orange-dark">*</span>
              </span>
              <ModeSelect value={modes} onChange={setModes} />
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
              <button type="button" disabled={!source || modes.length === 0} onClick={goSource} className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-50`}>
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
          setIntraRate('')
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
