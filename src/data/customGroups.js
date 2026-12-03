// Custom Groups: buckets of active clients that people name themselves (a client
// can sit in several at once). Only a way to slice data later. In-memory only,
// like the rest of the prototype; starts empty on purpose.
export const CUSTOM_GROUPS = []
let seq = 1

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export function fmtDate(d = new Date()) {
  return `${String(d.getDate()).padStart(2, '0')} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

export function createCustomGroup(name, clientIds, createdBy = '') {
  const now = new Date()
  const g = { id: `CG-${String(seq++).padStart(3, '0')}`, name: name.trim(), createdBy, clientIds: [...clientIds], updatedAt: now.getTime(), updatedOn: fmtDate(now) }
  CUSTOM_GROUPS.unshift(g)
  return g
}

export function updateCustomGroup(id, name, clientIds) {
  const g = CUSTOM_GROUPS.find((x) => x.id === id)
  if (!g) return null
  const now = new Date()
  Object.assign(g, { name: name.trim(), clientIds: [...clientIds], updatedAt: now.getTime(), updatedOn: fmtDate(now) })
  return g
}

export function deleteCustomGroup(id) {
  const i = CUSTOM_GROUPS.findIndex((x) => x.id === id)
  if (i >= 0) CUSTOM_GROUPS.splice(i, 1)
}
