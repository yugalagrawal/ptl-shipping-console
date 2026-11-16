import { todayDate, offsetDate } from '../../data/deliveries.js'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// 'YYYY-MM-DD' → Today / Tomorrow / Yesterday / '12 Nov'
export function fmtDay(dateStr) {
  if (!dateStr) return '—'
  if (dateStr === todayDate()) return 'Today'
  if (dateStr === offsetDate(1)) return 'Tomorrow'
  if (dateStr === offsetDate(-1)) return 'Yesterday'
  const [, m, d] = dateStr.split('-')
  return `${Number(d)} ${MONTHS[Number(m) - 1]}`
}

// epoch-ms → '10:42 AM'
export function fmtClock(ms) {
  if (!ms) return '—'
  return new Date(ms).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
}

// epoch-ms → 'Today, 10:42 AM' / 'Yesterday, 4:10 PM' / '12 Nov, 9:00 AM'
export function fmtWhen(ms) {
  if (!ms) return '—'
  const d = new Date(ms)
  const ds = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return `${fmtDay(ds)}, ${fmtClock(ms)}`
}
