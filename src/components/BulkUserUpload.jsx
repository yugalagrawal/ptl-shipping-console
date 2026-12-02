import { useMemo, useRef, useState } from 'react'
import Icon from './Icon.jsx'
import { btnPrimary, btnSecondary } from './ui.js'
import { parseCsv, downloadCsv } from '../utils/csv.js'

// Bulk user creation: download the template, fill it, upload it, check every
// row, then create the valid ones. Only LT Team users can be created this way:
// Organization is always LT Team and Product access is always Flow Web, so
// neither is a column. Partner and Client logins are created one by one.
const HEADERS = ['First Name', 'Last Name', 'Phone', 'User Email', 'Manager Email']
const EXAMPLE = ['Asha', 'Verma', '+919800000000', 'asha.verma@letstransport.team', 'priya.sharma@letstransport.team']
const MAX_ROWS = 50
const EMAIL_RE = /^\S+@\S+\.\S+$/
const PHONE_RE = /^\+?\d[\d\s-]{8,14}$/
const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '')
const COLS = { firstname: 'firstName', lastname: 'lastName', phone: 'phone', useremail: 'email', manageremail: 'managerEmail' }

function checkRows(text, existingEmails) {
  const table = parseCsv(text)
  if (table.length === 0) return { error: 'The file is empty.' }
  const index = {}
  table[0].forEach((h, i) => { const key = COLS[norm(h)]; if (key) index[key] = i })
  const missing = ['firstName', 'lastName', 'email', 'managerEmail'].filter((k) => index[k] === undefined)
  if (missing.length) {
    const label = { firstName: 'First Name', lastName: 'Last Name', email: 'User Email', managerEmail: 'Manager Email' }
    return { error: `Column ${missing.map((k) => label[k]).join(', ')} not found. Please use the template.` }
  }
  const body = table.slice(1).filter((r) => r[index.email]?.trim().toLowerCase() !== EXAMPLE[3])
  if (body.length === 0) return { error: 'No users found. Add one user per row under the headings.' }
  if (body.length > MAX_ROWS) return { error: `Please upload at most ${MAX_ROWS} users at a time.` }

  const get = (r, k) => (index[k] === undefined ? '' : (r[index[k]] ?? '').trim())
  const rows = body.map((r, i) => ({
    line: i + 2,
    firstName: get(r, 'firstName'),
    lastName: get(r, 'lastName'),
    phone: get(r, 'phone'),
    email: get(r, 'email').toLowerCase(),
    managerEmail: get(r, 'managerEmail').toLowerCase(),
    errors: [],
  }))
  const inFile = new Set(rows.map((r) => r.email).filter((e) => EMAIL_RE.test(e)))
  const seen = new Map()
  rows.forEach((r) => {
    if (!r.firstName) r.errors.push('First name missing')
    if (!r.lastName) r.errors.push('Last name missing')
    if (!r.email) r.errors.push('User email missing')
    else if (!EMAIL_RE.test(r.email)) r.errors.push('User email is not valid')
    else if (existingEmails.has(r.email)) r.errors.push('A user with this email already exists')
    else if (seen.has(r.email)) r.errors.push(`Same email as row ${seen.get(r.email)}`)
    else seen.set(r.email, r.line)
    if (r.phone && !PHONE_RE.test(r.phone)) r.errors.push('Phone is not valid')
    if (!r.managerEmail) r.errors.push('Manager email missing')
    else if (!EMAIL_RE.test(r.managerEmail)) r.errors.push('Manager email is not valid')
    else if (r.managerEmail === r.email) r.errors.push('A user cannot be their own manager')
    else if (!existingEmails.has(r.managerEmail) && !inFile.has(r.managerEmail)) r.errors.push('Manager not found, add them first')
  })
  return { rows }
}

export default function BulkUserUpload({ existingUsers, onCreate, onClose }) {
  const inputRef = useRef(null)
  const [fileName, setFileName] = useState('')
  const [result, setResult] = useState(null) // { error } | { rows }
  const existingEmails = useMemo(() => new Set(existingUsers.map((u) => u.email.toLowerCase())), [existingUsers])

  async function onFile(file) {
    if (!file) return
    setFileName(file.name)
    setResult(checkRows(await file.text(), existingEmails))
  }

  const rows = result?.rows ?? []
  const valid = rows.filter((r) => r.errors.length === 0)
  const bad = rows.length - valid.length

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4" onClick={onClose}>
      <div className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-soft" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-brand-navy-dark via-brand-navy to-brand-navy-light px-5 py-3">
          <div>
            <h2 className="text-base font-semibold text-white">Create users from CSV</h2>
            <p className="text-xs text-slate-300">Add many LT Team users in one go.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 transition-colors hover:bg-white/10 hover:text-white">
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M4 4l8 8M12 4l-8 8" /></svg>
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="text-xs font-semibold text-slate-800">1. Download the template</p>
              <p className="mt-1 text-xs text-slate-500">Fill one user per row. Phone is optional. Manager Email is the email of an existing user.</p>
              <button type="button" onClick={() => downloadCsv('user-upload-template.csv', [HEADERS, EXAMPLE])} className={`${btnSecondary} mt-3 inline-flex items-center gap-1.5`}>
                <Icon name="download" className="h-4 w-4" />
                Download template
              </button>
            </div>
            <div className="rounded-xl border border-slate-200 p-3.5">
              <p className="text-xs font-semibold text-slate-800">2. Upload the filled file</p>
              <p className="mt-1 text-xs text-slate-500">{fileName ? fileName : 'CSV file, up to 50 users. The example row in the template is ignored.'}</p>
              <input ref={inputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = '' }} />
              <button type="button" onClick={() => inputRef.current?.click()} className={`${btnSecondary} mt-3 inline-flex items-center gap-1.5`}>
                <Icon name="upload" className="h-4 w-4" />
                {fileName ? 'Choose another file' : 'Choose CSV file'}
              </button>
            </div>
          </div>

          <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
            Everyone is created under <b className="font-semibold text-slate-700">LT Team</b> with <b className="font-semibold text-slate-700">Flow Web</b> access. Partner and Client users can only be created one by one.
          </p>

          {result?.error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-600">{result.error}</p>}

          {rows.length > 0 && (
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700">{valid.length} ready</span>
                {bad > 0 && <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-medium text-rose-600">{bad} with errors, will be skipped</span>}
              </div>
              <div className="max-h-[300px] overflow-auto rounded-xl border border-slate-200">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-slate-50">
                    <tr className="text-left text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                      <th className="px-3 py-2">Row</th>
                      <th className="px-3 py-2">Name</th>
                      <th className="px-3 py-2">User email</th>
                      <th className="px-3 py-2">Manager email</th>
                      <th className="px-3 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.line} className="border-t border-slate-100">
                        <td className="px-3 py-2 tabular-nums text-slate-400">{r.line}</td>
                        <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-800">{`${r.firstName} ${r.lastName}`.trim() || '—'}</td>
                        <td className="px-3 py-2 text-slate-600">{r.email || '—'}</td>
                        <td className="px-3 py-2 text-slate-600">{r.managerEmail || '—'}</td>
                        <td className="px-3 py-2">
                          {r.errors.length === 0 ? <span className="font-medium text-emerald-600">Ready</span> : <span className="text-rose-600">{r.errors.join(' · ')}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3">
          <button type="button" onClick={onClose} className={btnSecondary}>Cancel</button>
          <button type="button" disabled={valid.length === 0} onClick={() => onCreate(valid)} className={`${btnPrimary} disabled:cursor-not-allowed disabled:opacity-50`}>
            {valid.length > 0 ? `Create ${valid.length} ${valid.length === 1 ? 'user' : 'users'}` : 'Create users'}
          </button>
        </div>
      </div>
    </div>
  )
}
