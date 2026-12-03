import { useState } from 'react'
import Icon from './Icon.jsx'
import { CLIENT_COLUMNS } from '../data/clientColumns.js'

// "Download CSV" confirmation: what you will get (rows, columns, filters) and a small preview. Dummy download.
export default function ClientCsvModal({ columnIds, rowCount, filters, onClose, columns = CLIENT_COLUMNS, noun = 'client', filePrefix = 'client-list' }) {
  const [done, setDone] = useState(false)
  const cols = columns.filter((c) => columnIds.includes(c.id))
  const d = new Date()
  const file = `${filePrefix}_${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.csv`

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4" onClick={onClose}>
      <div className="flex max-h-[88vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-soft" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
          <h3 className="text-sm font-semibold text-slate-900">{done ? 'Download started' : `Download ${noun} data`}</h3>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <Icon name="close" className="h-4 w-4" />
          </button>
        </div>

        {done ? (
          <div className="flex flex-col items-center px-6 py-10 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <Icon name="download" className="h-6 w-6" />
            </span>
            <div className="mt-3 text-base font-semibold text-slate-900">{file}</div>
            <p className="mt-1 text-sm text-slate-500">{rowCount} {rowCount === 1 ? 'row' : 'rows'} · {cols.length} columns. Check your Downloads folder.</p>
            <p className="mt-3 text-[11px] text-slate-400">Demo only: no file is actually created in this prototype.</p>
            <button type="button" onClick={onClose} className="mt-5 rounded-xl bg-brand-orange px-4 py-2 text-sm font-medium text-white hover:bg-brand-orange-dark">Done</button>
          </div>
        ) : (
          <>
            <div className="space-y-4 px-5 py-5">
              <p className="text-sm text-slate-700">
                <span className="font-semibold text-slate-900">{rowCount} {rowCount === 1 ? noun : noun + 's'}</span> with these {cols.length} {cols.length === 1 ? 'column' : 'columns'} will be downloaded as a CSV.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {cols.map((c) => <span key={c.id} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{c.label}</span>)}
              </div>
              <p className="text-xs text-slate-400">{filters.length ? filters.join(' · ') : `All ${noun}s`}</p>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-100 px-5 py-3">
              <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
              <button type="button" onClick={() => setDone(true)} className="inline-flex items-center gap-1.5 rounded-xl bg-brand-orange px-4 py-2 text-sm font-medium text-white hover:bg-brand-orange-dark">
                <Icon name="download" className="h-4 w-4" />
                Download {rowCount} {rowCount === 1 ? 'row' : 'rows'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
