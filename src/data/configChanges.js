// "Configuration Change Requested" — a later change to an ACTIVE client's configuration.
// The live values (data/clientConfigFields.js) stay untouched until Sales Admin
// approves; the request carries the full proposed configuration plus a
// before/after diff. In-memory only, like the rest of the prototype.
import { getClientConfigValues, saveClientConfigValues, configDiff } from './clientConfigFields.js'

export const CONFIG_CHANGE_STATUS = {
  PENDING: 'configuration_changed',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  WITHDRAWN: 'withdrawn',
}
export const CONFIG_CHANGE_LABEL = {
  [CONFIG_CHANGE_STATUS.PENDING]: 'Configuration Change Requested',
  [CONFIG_CHANGE_STATUS.APPROVED]: 'Approved',
  [CONFIG_CHANGE_STATUS.REJECTED]: 'Correction Requested',
  [CONFIG_CHANGE_STATUS.WITHDRAWN]: 'Withdrawn',
}
export const CONFIG_CHANGE_BADGE = {
  [CONFIG_CHANGE_STATUS.PENDING]: 'bg-violet-50 text-violet-700',
  [CONFIG_CHANGE_STATUS.APPROVED]: 'bg-emerald-50 text-emerald-700',
  [CONFIG_CHANGE_STATUS.REJECTED]: 'bg-rose-50 text-rose-700',
  [CONFIG_CHANGE_STATUS.WITHDRAWN]: 'bg-slate-100 text-slate-500',
}

export const CONFIG_CHANGES = []
let seq = 1

export function addConfigChange({ clientId, clientName, from, to, raisedBy, raisedAt = 'Just now', status = CONFIG_CHANGE_STATUS.PENDING, comment = '' }) {
  const row = { id: `cc-${seq++}`, clientId, clientName, from, to, changes: configDiff(from, to), raisedBy, raisedAt, status, comment }
  CONFIG_CHANGES.unshift(row)
  return row
}

// Sales Executive's Save on an active client — queues the change instead of applying it.
export function submitConfigChange(client, to, raisedBy) {
  return addConfigChange({ clientId: client.id, clientName: client.name, from: getClientConfigValues(client.id), to, raisedBy })
}

export const pendingConfigChange = (clientId) => CONFIG_CHANGES.find((c) => c.clientId === clientId && c.status === CONFIG_CHANGE_STATUS.PENDING) ?? null
export const lastConfigDecision = (clientId) => CONFIG_CHANGES.find((c) => c.clientId === clientId && c.status !== CONFIG_CHANGE_STATUS.PENDING && c.status !== CONFIG_CHANGE_STATUS.WITHDRAWN) ?? null

// Sales Admin's approval — only now do the values go live.
export function approveConfigChange(id, by) {
  const row = CONFIG_CHANGES.find((c) => c.id === id)
  if (!row || row.status !== CONFIG_CHANGE_STATUS.PENDING) return null
  saveClientConfigValues(row.clientId, row.to)
  row.status = CONFIG_CHANGE_STATUS.APPROVED
  row.decidedBy = by
  return row
}
export function rejectConfigChange(id, comment, by) {
  const row = CONFIG_CHANGES.find((c) => c.id === id)
  if (!row) return null
  row.status = CONFIG_CHANGE_STATUS.REJECTED
  row.comment = comment
  row.decidedBy = by
  return row
}
export function withdrawConfigChange(id) {
  const row = CONFIG_CHANGES.find((c) => c.id === id)
  if (row) row.status = CONFIG_CHANGE_STATUS.WITHDRAWN
  return row
}

// ── Examples ─────────────────────────────────────────────────────────────────
// Later changes on active clients, so the "Configuration Changed" flow has
// something to show: two awaiting Sales Admin, one sent back with a comment.
const base = (id) => getClientConfigValues(id)
addConfigChange({
  clientId: 'nykaa', clientName: 'Nykaa', raisedBy: 'Priya Sharma', raisedAt: 'Yesterday, 4:20 PM',
  from: base('nykaa'), to: { ...base('nykaa'), 'docket-risk-cover': "Owner's Risk" },
  status: CONFIG_CHANGE_STATUS.REJECTED, comment: "Keep Carrier's Risk until the contract is renewed in January.",
})
addConfigChange({
  clientId: 'mamaearth', clientName: 'Mamaearth', raisedBy: 'Priya Sharma', raisedAt: '2 hours ago',
  from: base('mamaearth'), to: { ...base('mamaearth'), 'docket-pod-type': 'Consignee GRN' },
})
addConfigChange({
  clientId: 'lenskart', clientName: 'Lenskart', raisedBy: 'Rahul Mehta', raisedAt: '35 minutes ago',
  from: base('lenskart'), to: { ...base('lenskart'), 'pricing-on-docket': 'No', 'docket-payment-term': 'Paid' },
})
