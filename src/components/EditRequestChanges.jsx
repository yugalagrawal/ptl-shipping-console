import { fmtValue } from '../data/clientEditRequests.js'

// The list of requested changes, grouped by section — shared by the request page
// (summary + my requests) and Client Approvals so everyone reads the same thing.
const KIND = {
  update: { label: 'Update', cls: 'bg-violet-50 text-violet-700' },
  add: { label: 'Add', cls: 'bg-emerald-50 text-emerald-700' },
  other: { label: 'Other', cls: 'bg-amber-50 text-amber-700' },
}

function Value({ ch }) {
  if (ch.kind === 'other') return <span className="whitespace-pre-line text-slate-800">{ch.to}</span>
  if (ch.kind === 'add' && ch.text) return <span className="text-slate-800">{ch.text}</span>
  if (ch.kind === 'add' && ch.section === 'registrations') {
    const t = ch.to
    return <span className="text-slate-800">{t.idType} {t.idNumber} · {[t.address, t.city, t.state, t.pincode].filter(Boolean).join(', ')}</span>
  }
  if (ch.section === 'documents') return <span className="text-slate-800">{ch.to.type} · {ch.to.fileName}</span>
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2">
      <span className="text-slate-400 line-through decoration-slate-300">{fmtValue(ch.from)}</span>
      <span className="text-slate-300">→</span>
      <span className="font-medium text-slate-900">{fmtValue(ch.to)}</span>
    </span>
  )
}

export default function EditRequestChanges({ changes, onRemove }) {
  const sections = [...new Set(changes.map((c) => c.sectionLabel))]
  return (
    <div className="space-y-3">
      {sections.map((s) => (
        <div key={s} className="overflow-hidden rounded-xl ring-1 ring-slate-200">
          <div className="bg-slate-50 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{s}</div>
          <ul className="divide-y divide-slate-100 bg-white">
            {changes.filter((c) => c.sectionLabel === s).map((ch) => (
              <li key={ch.id} className="flex items-start gap-3 px-3.5 py-2.5 text-[13px]">
                <span className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${KIND[ch.kind].cls}`}>{KIND[ch.kind].label}</span>
                <div className="min-w-0 flex-1">
                  <div className="text-[11px] text-slate-400">{ch.label}</div>
                  <Value ch={ch} />
                </div>
                {onRemove && (
                  <button type="button" onClick={() => onRemove(ch)} className="shrink-0 text-xs font-medium text-slate-400 hover:text-rose-600">Remove</button>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
