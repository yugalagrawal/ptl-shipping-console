import { useMemo, useState } from 'react'
import BackButton from '../../components/BackButton.jsx'
import Icon from '../../components/Icon.jsx'
import { ClientTile } from '../../components/clientList.jsx'
import EditRequestChanges from '../../components/EditRequestChanges.jsx'
import { card, btnPrimary, btnSecondary } from '../../components/ui.js'
import { useAuth } from '../../context/AuthContext.jsx'
import { ACTIVE_CLIENTS_SEED } from '../../data/clients.js'
import { INDIAN_STATES } from '../../data/geo.js'
import {
  EDIT_SECTIONS, EDIT_REQUESTS, EDIT_STAGE, EDIT_STAGE_LABEL, EDIT_STAGE_BADGE, REGISTRATION_TYPES, DOCUMENT_TYPES,
  addEditRequest, withdrawEditRequest, isOpenEditStage, currentValue, fmtValue, activeClientById,
} from '../../data/clientEditRequests.js'

const LABEL = 'mb-1 flex items-center justify-between gap-2 text-xs font-medium text-slate-500'
const INPUT = 'w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40'
const CHANGED = 'border-violet-300 bg-violet-50/40'
const uid = () => Math.random().toString(36).slice(2, 9)

// One editable field: shows what is live today and highlights once it differs.
function FieldInput({ field, value, current, onChange }) {
  const changed = value !== undefined && String(value) !== String(current)
  const cls = `${INPUT} ${changed ? CHANGED : ''}`
  const v = value === undefined ? current : value
  let control
  if (field.type === 'select' || field.type === 'state' || field.type === 'bool') {
    const opts = field.type === 'state' ? INDIAN_STATES : field.type === 'bool' ? ['Yes', 'No'] : field.options
    const shown = field.type === 'bool' ? (v === true || v === 'Yes' ? 'Yes' : 'No') : v
    control = (
      <select value={shown} onChange={(e) => onChange(field.type === 'bool' ? e.target.value === 'Yes' : e.target.value)} className={cls}>
        {!opts.includes(shown) && <option value={shown}>{shown || 'Select'}</option>}
        {opts.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    )
  } else if (field.type === 'date') {
    control = <input type="date" value={v} onChange={(e) => onChange(e.target.value)} className={cls} />
  } else {
    const clean = (s) => (field.type === 'number' ? s.replace(/[^\d.]/g, '') : field.type === 'tel' ? s.replace(/\D/g, '').slice(0, 10) : field.type === 'pin' ? s.replace(/\D/g, '').slice(0, 6) : s)
    control = <input type={field.type === 'email' ? 'email' : 'text'} inputMode={['number', 'tel', 'pin'].includes(field.type) ? 'numeric' : undefined} value={v} onChange={(e) => onChange(clean(e.target.value))} className={cls} />
  }
  return (
    <label className={`block ${field.wide ? 'sm:col-span-2' : ''}`}>
      <span className={LABEL}>
        {field.label}
        {changed && <button type="button" onClick={(e) => { e.preventDefault(); onChange(undefined) }} className="text-[11px] font-medium text-violet-600 hover:underline">Reset</button>}
      </span>
      {control}
      <span className="mt-1 block truncate text-[11px] text-slate-400">Live now: {fmtValue(current)}</span>
    </label>
  )
}

function PersonInput({ field, value, current, onChange }) {
  const base = value ?? current
  const [first = '', ...rest] = String(base).split(' ')
  const last = rest.join(' ')
  const changed = value !== undefined && value !== current
  const set = (f, l) => onChange(`${f} ${l}`.trim())
  const cls = `${INPUT} ${changed ? CHANGED : ''}`
  return (
    <div className={field.wide ? 'sm:col-span-2' : ''}>
      <span className={LABEL}>
        {field.label}
        {changed && <button type="button" onClick={() => onChange(undefined)} className="text-[11px] font-medium text-violet-600 hover:underline">Reset</button>}
      </span>
      <div className="grid grid-cols-2 gap-2">
        <input value={first} onChange={(e) => set(e.target.value.replace(/[^A-Za-z .'-]/g, ''), last)} placeholder="First name" className={cls} />
        <input value={last} onChange={(e) => set(first, e.target.value.replace(/[^A-Za-z .'-]/g, ''))} placeholder="Last name" className={cls} />
      </div>
      <span className="mt-1 block text-[11px] text-slate-400">Live now: {fmtValue(current)}</span>
    </div>
  )
}

function AddBox({ title, hint, children, onAdd, disabled }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/50 p-4">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-slate-800">{title}</span>
        {hint && <span className="text-[11px] text-slate-400">{hint}</span>}
      </div>
      {children}
      <div className="mt-3 flex justify-end">
        <button type="button" disabled={disabled} onClick={onAdd} className={`${btnSecondary} !py-1.5 text-xs disabled:cursor-not-allowed disabled:opacity-40`}>
          <Icon name="plus" className="h-3.5 w-3.5" /> Add to request
        </button>
      </div>
    </div>
  )
}

const BLANK_REG = { idType: REGISTRATION_TYPES[0], idNumber: '', address: '', pincode: '', city: '', state: '' }

function NewRequest({ onSubmitted }) {
  const { user, hasFunction } = useAuth()
  const fromAdmin = hasFunction('client-approvals.manage-onboarding')
  const [clientId, setClientId] = useState('')
  const [sectionId, setSectionId] = useState(EDIT_SECTIONS[0].id)
  const [drafts, setDrafts] = useState({}) // key -> proposed value
  const [adds, setAdds] = useState([]) // whole new rows: registration | document | other
  const [reg, setReg] = useState(BLANK_REG)
  const [doc, setDoc] = useState({ type: DOCUMENT_TYPES[0], fileName: '' })
  const [other, setOther] = useState({ title: '', detail: '' })
  const [reason, setReason] = useState('')

  const client = activeClientById(clientId)
  const section = EDIT_SECTIONS.find((s) => s.id === sectionId)
  const setDraft = (key, v) => setDrafts((d) => { const n = { ...d }; if (v === undefined) delete n[key]; else n[key] = v; return n })
  const reset = (id) => { setClientId(id); setDrafts({}); setAdds([]); setReason(''); setSectionId(EDIT_SECTIONS[0].id) }

  // Every change = a field whose proposed value differs from what is live + every added row.
  const changes = useMemo(() => {
    if (!client) return []
    const out = []
    for (const s of EDIT_SECTIONS) {
      if (s.kind === 'list') {
        for (const row of client.details?.identifications ?? []) {
          for (const f of s.fields) {
            const key = `${s.id}|${row.id}|${f.id}`
            const cur = row[f.id] ?? ''
            if (drafts[key] !== undefined && String(drafts[key]) !== String(cur)) out.push({ id: key, section: s.id, sectionLabel: s.label, kind: 'update', rowId: row.id, fieldId: f.id, label: `${row.idType} ${row.idNumber} · ${f.label}`, from: cur, to: drafts[key] })
          }
        }
      } else if (s.fields) {
        for (const f of s.fields) {
          const key = `${s.id}||${f.id}`
          const cur = currentValue(client, s, f)
          if (drafts[key] !== undefined && String(drafts[key]) !== String(cur)) out.push({ id: key, section: s.id, sectionLabel: s.label, kind: 'update', fieldId: f.id, label: f.label, from: cur, to: drafts[key] })
        }
      }
    }
    return [...out, ...adds]
  }, [client, drafts, adds])
  const countFor = (id) => changes.filter((c) => c.section === id).length
  const remove = (ch) => (ch.kind === 'update' ? setDraft(ch.id, undefined) : setAdds((a) => a.filter((x) => x.id !== ch.id)))

  const regOk = reg.idNumber.trim() && reg.address.trim() && /^\d{6}$/.test(reg.pincode) && reg.city.trim() && reg.state
  const addReg = () => { setAdds((a) => [...a, { id: uid(), section: 'registrations', sectionLabel: 'Registrations', kind: 'add', label: `New ${reg.idType}`, from: '', to: { ...reg } }]); setReg(BLANK_REG) }
  const addDoc = () => { setAdds((a) => [...a, { id: uid(), section: 'documents', sectionLabel: 'KYC documents', kind: 'add', label: 'New document', from: '', to: { ...doc } }]); setDoc({ type: DOCUMENT_TYPES[0], fileName: '' }) }
  const addOther = () => { setAdds((a) => [...a, { id: uid(), section: 'other', sectionLabel: 'Other change', kind: 'other', label: other.title.trim(), from: '', to: other.detail.trim() }]); setOther({ title: '', detail: '' }) }

  const canSubmit = client && changes.length > 0 && reason.trim().length > 0
  const submit = () => {
    addEditRequest({ clientId: client.id, clientName: client.name, changes, reason: reason.trim(), raisedBy: user?.name ?? 'You', fromAdmin })
    reset('')
    onSubmitted()
  }

  const idRows = client?.details?.identifications ?? []
  return (
    <div className="space-y-5">
      <section className={`${card} p-5`}>
        <div className="grid items-end gap-4 sm:grid-cols-[minmax(0,320px)_1fr]">
          <label className="block">
            <span className={LABEL}>Client</span>
            <select value={clientId} onChange={(e) => reset(e.target.value)} className={INPUT}>
              <option value="">Select an approved client</option>
              {ACTIVE_CLIENTS_SEED.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-600">Approval route</span>
            {!fromAdmin && <><span className="rounded-full bg-violet-50 px-2.5 py-1 font-medium text-violet-700">Sales Admin</span><span>→</span></>}
            <span className="rounded-full bg-sky-50 px-2.5 py-1 font-medium text-sky-700">Finance Admin</span>
            <span>→</span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">Applied to client</span>
          </div>
        </div>
      </section>

      {!client ? (
        <div className={`${card} px-6 py-12 text-center text-sm text-slate-400`}>Pick a client to start. You can change, add or update anything on its onboarding record.</div>
      ) : (
        <>
          <section className={`${card} overflow-hidden`}>
            <div className="flex gap-5 overflow-x-auto border-b border-slate-100 px-5">
              {EDIT_SECTIONS.map((s) => (
                <button key={s.id} type="button" onClick={() => setSectionId(s.id)} className={`-mb-px flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 py-3 text-sm font-medium transition-colors ${s.id === sectionId ? 'border-brand-orange text-slate-900' : 'border-transparent text-slate-400 hover:text-slate-600'}`}>
                  {s.label}
                  {countFor(s.id) > 0 && <span className="rounded-full bg-violet-100 px-1.5 text-[10px] font-semibold text-violet-700">{countFor(s.id)}</span>}
                </button>
              ))}
            </div>
            <div className="space-y-4 bg-slate-50/50 p-5">
              {section.kind === 'list' ? (
                <>
                  {idRows.map((row) => (
                    <div key={row.id} className="rounded-xl bg-white p-4 ring-1 ring-slate-200/70">
                      <div className="mb-3 text-sm font-semibold text-slate-800">{row.idType} <span className="font-normal text-slate-500">{row.idNumber}</span></div>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {section.fields.map((f) => { const key = `${section.id}|${row.id}|${f.id}`; return <FieldInput key={key} field={f} value={drafts[key]} current={row[f.id] ?? ''} onChange={(v) => setDraft(key, v)} /> })}
                      </div>
                    </div>
                  ))}
                  <AddBox title="Add a registration" hint="e.g. a new GSTIN for another state" onAdd={addReg} disabled={!regOk}>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <label className="block"><span className={LABEL}>Type</span><select value={reg.idType} onChange={(e) => setReg({ ...reg, idType: e.target.value })} className={INPUT}>{REGISTRATION_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
                      <label className="block"><span className={LABEL}>Number</span><input value={reg.idNumber} onChange={(e) => setReg({ ...reg, idNumber: e.target.value.toUpperCase() })} className={INPUT} /></label>
                      <label className="block sm:col-span-2"><span className={LABEL}>Address</span><input value={reg.address} onChange={(e) => setReg({ ...reg, address: e.target.value })} className={INPUT} /></label>
                      <label className="block"><span className={LABEL}>Pincode</span><input inputMode="numeric" value={reg.pincode} onChange={(e) => setReg({ ...reg, pincode: e.target.value.replace(/\D/g, '').slice(0, 6) })} className={INPUT} /></label>
                      <label className="block"><span className={LABEL}>City</span><input value={reg.city} onChange={(e) => setReg({ ...reg, city: e.target.value })} className={INPUT} /></label>
                      <label className="block"><span className={LABEL}>State</span><select value={reg.state} onChange={(e) => setReg({ ...reg, state: e.target.value })} className={INPUT}><option value="">Select state</option>{INDIAN_STATES.map((s) => <option key={s}>{s}</option>)}</select></label>
                    </div>
                  </AddBox>
                </>
              ) : section.kind === 'documents' ? (
                <>
                  <div className="rounded-xl bg-white ring-1 ring-slate-200/70">
                    <div className="border-b border-slate-100 px-4 py-2 text-xs font-semibold text-slate-500">On file</div>
                    <ul className="divide-y divide-slate-100">
                      {(client.details?.documents ?? []).map((d) => (
                        <li key={d.id} className="flex items-center justify-between px-4 py-2.5 text-[13px]"><span className="font-medium text-slate-800">{d.type}</span><span className={d.file ? 'text-slate-500' : 'text-amber-600'}>{d.file ? d.file.name ?? 'Uploaded' : 'Not uploaded'}</span></li>
                      ))}
                    </ul>
                  </div>
                  <AddBox title="Add or replace a document" hint="Choose the type and attach the file" onAdd={addDoc} disabled={!doc.fileName}>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label className="block"><span className={LABEL}>Document type</span><select value={doc.type} onChange={(e) => setDoc({ ...doc, type: e.target.value })} className={INPUT}>{DOCUMENT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></label>
                      <label className="block"><span className={LABEL}>File</span><input type="file" onChange={(e) => setDoc({ ...doc, fileName: e.target.files?.[0]?.name ?? '' })} className={`${INPUT} file:mr-3 file:rounded-lg file:border-0 file:bg-slate-100 file:px-3 file:py-1 file:text-xs file:font-medium`} /></label>
                    </div>
                  </AddBox>
                </>
              ) : section.kind === 'other' ? (
                <AddBox title="Anything else" hint="For changes not covered by the other tabs" onAdd={addOther} disabled={!other.title.trim() || !other.detail.trim()}>
                  <div className="grid gap-3">
                    <label className="block"><span className={LABEL}>What needs to change</span><input value={other.title} onChange={(e) => setOther({ ...other, title: e.target.value })} placeholder="e.g. Add a second billing contact" className={INPUT} /></label>
                    <label className="block"><span className={LABEL}>Details</span><textarea rows={3} value={other.detail} onChange={(e) => setOther({ ...other, detail: e.target.value })} placeholder="Describe exactly what should be added, updated or removed." className={INPUT} /></label>
                  </div>
                </AddBox>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {section.fields.map((f) => {
                    const key = `${section.id}||${f.id}`
                    const cur = currentValue(client, section, f)
                    return f.type === 'person'
                      ? <PersonInput key={key} field={f} value={drafts[key]} current={cur} onChange={(v) => setDraft(key, v)} />
                      : <FieldInput key={key} field={f} value={drafts[key]} current={cur} onChange={(v) => setDraft(key, v)} />
                  })}
                </div>
              )}
            </div>
          </section>

          <section className={`${card} p-5`}>
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Your request</h2>
              <span className="text-xs text-slate-400">{changes.length} change{changes.length === 1 ? '' : 's'}</span>
            </div>
            {changes.length === 0 ? (
              <p className="rounded-xl bg-slate-50 px-4 py-6 text-center text-sm text-slate-400">Nothing yet — edit a field above, or add a registration, document or other change.</p>
            ) : (
              <EditRequestChanges changes={changes} onRemove={remove} />
            )}
            <label className="mt-4 block">
              <span className={LABEL}>Reason for the change <span className="text-rose-500">*</span></span>
              <textarea rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is this needed? Approvers see this first." className={INPUT} />
            </label>
            <div className="mt-4 flex items-center justify-end gap-3">
              <span className="text-xs text-slate-400">Live values stay as they are until approved.</span>
              <button type="button" disabled={!canSubmit} onClick={submit} className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-40`}>
                Submit for approval
              </button>
            </div>
          </section>
        </>
      )}
    </div>
  )
}

function RequestsList() {
  const [, bump] = useState(0)
  const [openId, setOpenId] = useState(null)
  const rows = EDIT_REQUESTS.filter((r) => r.stage !== EDIT_STAGE.WITHDRAWN)
  if (rows.length === 0) return <div className={`${card} px-6 py-12 text-center text-sm text-slate-400`}>No edit requests yet.</div>
  return (
    <div className={`${card} divide-y divide-slate-100 overflow-hidden`}>
      {rows.map((r) => {
        const open = openId === r.id
        return (
          <div key={r.id} className={open ? 'bg-slate-50/40' : ''}>
            <button type="button" onClick={() => setOpenId(open ? null : r.id)} className="flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-slate-50/70">
              <ClientTile name={r.clientName} />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium text-slate-900">{r.clientName}</div>
                <div className="mt-0.5 text-xs text-slate-400">{r.changes.length} change{r.changes.length === 1 ? '' : 's'} · by {r.raisedBy} · {r.raisedAt}</div>
              </div>
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${EDIT_STAGE_BADGE[r.stage]}`}>{EDIT_STAGE_LABEL[r.stage]}</span>
              <Icon name="chevron" className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : '-rotate-90'}`} />
            </button>
            {open && (
              <div className="space-y-3 border-t border-slate-100 p-5">
                <p className="text-sm text-slate-600"><span className="font-medium text-slate-800">Reason:</span> {r.reason}</p>
                <EditRequestChanges changes={r.changes} />
                {r.stage === EDIT_STAGE.REJECTED && r.comment && <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 ring-1 ring-rose-100"><span className="font-semibold">Reviewer:</span> {r.comment}</div>}
                {isOpenEditStage(r.stage) && (
                  <button type="button" onClick={() => { withdrawEditRequest(r.id); bump((n) => n + 1) }} className="text-xs font-medium text-slate-500 hover:text-slate-800">Withdraw request</button>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

export default function ClientEditRequest() {
  const [tab, setTab] = useState('new')
  const openCount = EDIT_REQUESTS.filter((r) => isOpenEditStage(r.stage)).length
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <BackButton />
        <h1 className="text-[26px] font-semibold tracking-tight text-slate-900">Client Edit Request</h1>
        <p className="mt-0.5 text-xs text-slate-500">Change, add or update anything on an approved client. Nothing goes live until it is approved.</p>
      </div>
      <div className="flex gap-1 rounded-xl bg-slate-100 p-1 text-sm font-medium sm:w-fit">
        {[['new', 'New request'], ['all', `Requests${openCount ? ` (${openCount} open)` : ''}`]].map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)} className={`rounded-lg px-4 py-1.5 transition-colors ${tab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>{label}</button>
        ))}
      </div>
      {tab === 'new' ? <NewRequest onSubmitted={() => setTab('all')} /> : <RequestsList />}
    </div>
  )
}
