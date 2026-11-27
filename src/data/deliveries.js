// Delivery Module (last mile) — the mirror of the Pickup Module.
//
// A parcel (one docket, N boxes) lands here when it REACHES its destination
// Mini Hub and is waiting for last-mile delivery. From there it moves:
//   at_hub              — reached the destination Mini Hub, ready for delivery
//                         (this is the pool DRS grouping reads from)
//   drs_assigned        — batched into a DRS (Delivery Run Sheet), vehicle + captain assigned
//   out_for_delivery    — captain started the run and loaded the parcel
//   delivered           — handed to the consignee, POD captured
//   delivery_exception  — attempt failed (reason is mandatory); ops then
//                         re-attempts it or returns it to origin
//   return_to_origin    — ops gave up on delivery and is sending it back
//
// DRS (data below) is the Delivery Run Sheet — same idea and same automatic
// suggestion as the PRS in the Pickup Module: group waiting parcels by their
// Mini Hub, pack them onto the nearest available vehicle up to its capacity
// (and a max number of stops), order the stops by pincode so the run is a
// sensible loop, and let a supervisor edit before generating.
//
// All demo data below is generated relative to "today" so the dashboard always
// looks live (some parcels breached, some due today, some tomorrow).
import { MINI_HUBS } from './pickups.js'

export { MINI_HUBS }

export const DELIVERY_STATUS = {
  AT_HUB: 'at_hub',
  ASSIGNED: 'drs_assigned',
  OUT: 'out_for_delivery',
  DELIVERED: 'delivered',
  EXCEPTION: 'delivery_exception',
  RETURNING: 'return_to_origin',
}

export const DELIVERY_STATUS_LABEL = {
  [DELIVERY_STATUS.AT_HUB]: 'Ready for delivery',
  [DELIVERY_STATUS.ASSIGNED]: 'DRS assigned',
  [DELIVERY_STATUS.OUT]: 'Out for delivery',
  [DELIVERY_STATUS.DELIVERED]: 'Delivered',
  [DELIVERY_STATUS.EXCEPTION]: 'Delivery exception',
  [DELIVERY_STATUS.RETURNING]: 'Returning to origin',
}

export const DELIVERY_STATUS_BADGE = {
  [DELIVERY_STATUS.AT_HUB]: 'bg-cyan-50 text-cyan-700',
  [DELIVERY_STATUS.ASSIGNED]: 'bg-sky-50 text-sky-700',
  [DELIVERY_STATUS.OUT]: 'bg-violet-50 text-violet-700',
  [DELIVERY_STATUS.DELIVERED]: 'bg-emerald-50 text-emerald-700',
  [DELIVERY_STATUS.EXCEPTION]: 'bg-red-50 text-red-600',
  [DELIVERY_STATUS.RETURNING]: 'bg-slate-100 text-slate-600',
}

export const DELIVERY_TYPE = { STANDARD: 'standard', APPOINTMENT: 'appointment', PRIORITY: 'priority', REATTEMPT: 'reattempt' }
export const DELIVERY_TYPE_LABEL = {
  [DELIVERY_TYPE.STANDARD]: 'Standard',
  [DELIVERY_TYPE.APPOINTMENT]: 'Appointment',
  [DELIVERY_TYPE.PRIORITY]: 'Priority',
  [DELIVERY_TYPE.REATTEMPT]: 'Re-attempt',
}

// Why a delivery attempt failed — marked by the captain at the drop (reason is mandatory).
export const EXCEPTION_REASONS = [
  'Consignee not available',
  'Premises closed',
  'Wrong or incomplete address',
  'Consignee refused delivery',
  'Reschedule requested by consignee',
  'Damage or shortage reported',
  'COD amount not ready',
  'Entry restricted / no gate pass',
  'Other',
]

// How the consignee's receipt is captured (matches the client's "Proof of Delivery" setting).
export const POD_MODES = ['ePOD (OTP)', 'Signature', 'Photo', 'Consignee GRN']

// ---------- Last-mile fleet (small vehicles, one or two per hub) ----------
export const DELIVERY_VEHICLE_STATUS = { AVAILABLE: 'available', ON_RUN: 'on_run' }

export const DELIVERY_FLEET = [
  { id: 'DV-01', regNo: 'MH02 EF 4521', type: 'Tata Ace · up to 750 kg', capacityKg: 750, driverName: 'Santosh Jadhav', driverPhone: '9820011301', city: 'Mumbai', status: DELIVERY_VEHICLE_STATUS.AVAILABLE },
  { id: 'DV-02', regNo: 'MH47 GH 8812', type: 'Eicher Pro · up to 1.2 T', capacityKg: 1200, driverName: 'Pravin Shinde', driverPhone: '9820011302', city: 'Mumbai', status: DELIVERY_VEHICLE_STATUS.ON_RUN },
  { id: 'DV-09', regNo: 'MH04 KL 2290', type: 'Tata Ace · up to 750 kg', capacityKg: 750, driverName: 'Nitin Salvi', driverPhone: '9820011303', city: 'Mumbai', status: DELIVERY_VEHICLE_STATUS.AVAILABLE },
  { id: 'DV-03', regNo: 'KA03 MN 7741', type: 'Tata Ace · up to 750 kg', capacityKg: 750, driverName: 'Mohan Gowda', driverPhone: '9880033301', city: 'Bengaluru', status: DELIVERY_VEHICLE_STATUS.ON_RUN },
  { id: 'DV-04', regNo: 'KA51 AB 3320', type: 'Bolero Pickup · up to 1 T', capacityKg: 1000, driverName: 'Imran Pasha', driverPhone: '9880033302', city: 'Bengaluru', status: DELIVERY_VEHICLE_STATUS.AVAILABLE },
  { id: 'DV-05', regNo: 'HR26 CD 9087', type: 'Tata Ace · up to 750 kg', capacityKg: 750, driverName: 'Deepak Yadav', driverPhone: '9911022301', city: 'Gurugram', status: DELIVERY_VEHICLE_STATUS.AVAILABLE },
  { id: 'DV-08', regNo: 'HR55 EF 1209', type: 'Eicher Pro · up to 1.2 T', capacityKg: 1200, driverName: 'Rakesh Chauhan', driverPhone: '9911022302', city: 'Gurugram', status: DELIVERY_VEHICLE_STATUS.AVAILABLE },
  { id: 'DV-06', regNo: 'DL1L AB 2234', type: '3-wheeler · up to 500 kg', capacityKg: 500, driverName: 'Sanjay Kumar', driverPhone: '9911022303', city: 'New Delhi', status: DELIVERY_VEHICLE_STATUS.ON_RUN },
  { id: 'DV-07', regNo: 'GJ01 XY 6612', type: 'Tata Ace · up to 750 kg', capacityKg: 750, driverName: 'Hitesh Parmar', driverPhone: '9925055301', city: 'Ahmedabad', status: DELIVERY_VEHICLE_STATUS.AVAILABLE },
]

const vehicleLabel = (v) => (v ? `${v.regNo} · ${v.type}` : 'Unassigned')

// ---------- Demo parcels ----------
const DAY = 86400000
const HOUR = 3600000
const NOW = Date.now()
const pad = (n) => String(n).padStart(2, '0')
const dateStr = (offsetDays) => {
  const d = new Date(NOW + offsetDays * DAY)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
const ago = (hours) => NOW - hours * HOUR

const CLIENTS = ['Nykaa', 'Lenskart', 'Mamaearth', 'Oriflame', 'Wow Skin Science', 'CarDekho', 'boAt', 'Zepto', 'Licious', 'Meesho']
const FIRST = ['Priya', 'Rohit', 'Anita', 'Vikram', 'Sunita', 'Arjun', 'Meera', 'Karan', 'Divya', 'Sandeep', 'Neha', 'Imran', 'Kavita', 'Rahul', 'Pooja', 'Manoj', 'Shalini', 'Ajay']
const LAST = ['Sharma', 'Verma', 'Iyer', 'Reddy', 'Nair', 'Kapoor', 'Desai', 'Joshi', 'Gupta', 'Patel', 'Singh', 'Menon', 'Bose', 'Khan']
const SHOPS = ['Apex Retail', 'Sri Sai Traders', 'Metro Electronics', 'Green Leaf Stores', 'Urban Wardrobe', 'Bright Opticals', 'City Mobile Hub', 'Royal Pharma', 'Daily Fresh Mart']
const STREETS = ['MG Road', 'Link Road', 'Station Road', 'Ring Road', 'Industrial Estate Road', 'Main Market', 'Temple Street', 'Park Avenue', 'Gandhi Nagar']

// Delivery areas around each destination Mini Hub: [pincode, area, city, state]
const AREAS = {
  'mh-andheri-depot': [['400053', 'Andheri West', 'Mumbai', 'Maharashtra'], ['400069', 'Andheri East', 'Mumbai', 'Maharashtra'], ['400058', 'Juhu', 'Mumbai', 'Maharashtra'], ['400093', 'Marol', 'Mumbai', 'Maharashtra'], ['400102', 'Jogeshwari West', 'Mumbai', 'Maharashtra'], ['400064', 'Malad West', 'Mumbai', 'Maharashtra']],
  'mh-whitefield-depot': [['560066', 'Whitefield', 'Bengaluru', 'Karnataka'], ['560037', 'Marathahalli', 'Bengaluru', 'Karnataka'], ['560048', 'Mahadevapura', 'Bengaluru', 'Karnataka'], ['560103', 'Bellandur', 'Bengaluru', 'Karnataka'], ['560067', 'Kadugodi', 'Bengaluru', 'Karnataka']],
  'mh-udyog-vihar-yard': [['122015', 'Udyog Vihar', 'Gurugram', 'Haryana'], ['122001', 'Gurugram Old City', 'Gurugram', 'Haryana'], ['122002', 'Sector 14', 'Gurugram', 'Haryana'], ['122018', 'Sector 56', 'Gurugram', 'Haryana'], ['122009', 'DLF Phase 3', 'Gurugram', 'Haryana']],
  'mh-mundka-depot': [['110041', 'Mundka', 'New Delhi', 'Delhi'], ['110086', 'Rohini Sector 24', 'New Delhi', 'Delhi'], ['110081', 'Rohini Sector 21', 'New Delhi', 'Delhi'], ['110018', 'Tilak Nagar', 'New Delhi', 'Delhi']],
  'mh-vatva-yard': [['382445', 'Vatva', 'Ahmedabad', 'Gujarat'], ['382440', 'Odhav', 'Ahmedabad', 'Gujarat']],
}

let seq = 0
// One parcel/docket. `n` drives all the deterministic variation (names, boxes, COD…).
function mkParcel(hubId, opts = {}) {
  seq += 1
  const n = seq
  const hub = MINI_HUBS.find((h) => h.id === hubId)
  const areas = AREAS[hubId]
  const [pincode, area, city, state] = areas[n % areas.length]
  const boxes = 1 + (n % 5)
  const weightKg = Math.round(boxes * (14 + ((n * 3) % 21)))
  const isShop = n % 3 === 0
  const person = `${FIRST[n % FIRST.length]} ${LAST[(n * 5) % LAST.length]}`
  const cod = n % 5 === 0 ? [1850, 3200, 740, 2490][n % 4] : 0
  return {
    id: `DK2611${String(16000 + n).padStart(6, '0')}`,
    clientName: CLIENTS[n % CLIENTS.length],
    consignee: {
      name: isShop ? SHOPS[n % SHOPS.length] : person,
      contact: isShop ? person : '',
      phone: String(9800000000 + ((n * 7919123) % 99999999)).slice(0, 10),
      address: `${10 + n * 3}, ${STREETS[n % STREETS.length]}, ${area}`,
      pincode, city, state,
    },
    hubId, hubName: hub.name,
    boxes, weightKg, cod,
    type: DELIVERY_TYPE.STANDARD,
    scheduledDate: dateStr(0), scheduledTime: '',
    reachedHubAt: ago(2 + (n % 18)),
    status: DELIVERY_STATUS.AT_HUB,
    drsId: null,
    attempts: 0,
    exception: null,
    pod: null,
    ...opts,
  }
}

export const PARCELS_SEED = []
const add = (hubId, opts) => { const p = mkParcel(hubId, opts); PARCELS_SEED.push(p); return p }

// ---- 1) Reached the destination Mini Hub, waiting for delivery (the DRS pool) ----
// Andheri Depot — 8 waiting (enough for a suggestion; some breached / due today / appointment / priority)
;[
  { scheduledDate: dateStr(-1) },
  { scheduledDate: dateStr(-1) },
  { scheduledDate: dateStr(0) },
  { scheduledDate: dateStr(0), type: DELIVERY_TYPE.APPOINTMENT, scheduledTime: '11:00–13:00' },
  { scheduledDate: dateStr(0), type: DELIVERY_TYPE.PRIORITY },
  { scheduledDate: dateStr(1) },
  { scheduledDate: dateStr(1) },
  { scheduledDate: dateStr(1), type: DELIVERY_TYPE.APPOINTMENT, scheduledTime: '15:00–17:00' },
].forEach((o) => add('mh-andheri-depot', o))
// Whitefield Depot — 6 waiting
;[
  { scheduledDate: dateStr(-1) },
  { scheduledDate: dateStr(0) },
  { scheduledDate: dateStr(0) },
  { scheduledDate: dateStr(0), type: DELIVERY_TYPE.APPOINTMENT, scheduledTime: '10:00–12:00' },
  { scheduledDate: dateStr(1) },
  { scheduledDate: dateStr(1) },
].forEach((o) => add('mh-whitefield-depot', o))
// Udyog Vihar Yard — 5 waiting
;[
  { scheduledDate: dateStr(0) },
  { scheduledDate: dateStr(0), type: DELIVERY_TYPE.PRIORITY },
  { scheduledDate: dateStr(1) },
  { scheduledDate: dateStr(1) },
  { scheduledDate: dateStr(2) },
].forEach((o) => add('mh-udyog-vihar-yard', o))
// Mundka Depot — only 3 waiting (below the suggestion threshold → stays Unassigned)
;[{ scheduledDate: dateStr(0) }, { scheduledDate: dateStr(1) }, { scheduledDate: dateStr(1) }].forEach((o) => add('mh-mundka-depot', o))
// Vatva Yard — 1 waiting (also stays Unassigned)
add('mh-vatva-yard', { scheduledDate: dateStr(1) })

// ---- 2) Already on a DRS ----
function run(hubId, drsId, defs) {
  // defs: array of [status, extras?]
  return defs.map(([status, extra = {}]) => {
    const p = mkParcel(hubId, { status, drsId, reachedHubAt: ago(20 + (seq % 6)), ...extra })
    PARCELS_SEED.push(p)
    return p
  })
}
const D = DELIVERY_STATUS

// DRS-203 — Mundka, generated, not started yet (4 parcels, status DRS assigned)
const drs203 = run('mh-mundka-depot', 'DRS-203', [[D.ASSIGNED], [D.ASSIGNED], [D.ASSIGNED, { type: DELIVERY_TYPE.PRIORITY }], [D.ASSIGNED]])
// DRS-201 — Andheri, in progress (7 stops: 3 delivered, 1 exception, 3 still out)
const drs201 = run('mh-andheri-depot', 'DRS-201', [[D.DELIVERED], [D.DELIVERED], [D.DELIVERED], [D.EXCEPTION, { attempts: 1 }], [D.OUT], [D.OUT], [D.OUT]])
// DRS-202 — Whitefield, in progress (6 stops: 4 delivered, 2 out)
const drs202 = run('mh-whitefield-depot', 'DRS-202', [[D.DELIVERED], [D.DELIVERED], [D.DELIVERED], [D.DELIVERED], [D.OUT], [D.OUT]])
// DRS-200 — Andheri, yesterday, completed (6: 5 delivered, 1 exception)
const drs200 = run('mh-andheri-depot', 'DRS-200', [[D.DELIVERED], [D.DELIVERED], [D.DELIVERED], [D.DELIVERED], [D.DELIVERED], [D.EXCEPTION, { attempts: 1 }]])
// DRS-199 — Whitefield, yesterday, completed (5: 3 delivered, 2 exceptions)
const drs199 = run('mh-whitefield-depot', 'DRS-199', [[D.DELIVERED], [D.DELIVERED], [D.DELIVERED], [D.EXCEPTION, { attempts: 1 }], [D.EXCEPTION, { attempts: 2, type: DELIVERY_TYPE.REATTEMPT }]])
// DRS-204 — Udyog Vihar, this morning, completed (5: 4 delivered, 1 exception)
const drs204 = run('mh-udyog-vihar-yard', 'DRS-204', [[D.DELIVERED], [D.DELIVERED], [D.DELIVERED], [D.DELIVERED], [D.EXCEPTION, { attempts: 1 }]])

// Fill in POD for delivered parcels and the reason for each exception.
const EX_CYCLE = ['Consignee not available', 'Premises closed', 'Wrong or incomplete address', 'COD amount not ready', 'Reschedule requested by consignee']
let exIdx = 0
;[...drs201, ...drs202, ...drs200, ...drs199, ...drs204].forEach((p, i) => {
  const yesterdayRun = p.drsId === 'DRS-200' || p.drsId === 'DRS-199'
  if (p.status === D.DELIVERED) {
    const hoursAgo = yesterdayRun ? 20 - (i % 5) : 1 + (i % 6)
    p.scheduledDate = yesterdayRun ? dateStr(-1) : dateStr(0)
    const mode = POD_MODES[i % POD_MODES.length]
    p.pod = {
      mode,
      at: ago(hoursAgo),
      receiver: p.consignee.contact || p.consignee.name,
      relation: i % 4 === 0 ? 'Security / reception' : 'Self',
      geoOk: true,
      status: 'captured',
      // two PODs are delivered but not fully synced yet — shows the "POD pending" queue
      ...(i === 3 || i === 9 ? { status: 'pending', geoOk: false } : {}),
      ...(mode === 'ePOD (OTP)' ? { otp: String(1000 + ((i * 731) % 8999)) } : {}),
    }
  } else if (p.status === D.EXCEPTION) {
    p.scheduledDate = yesterdayRun ? dateStr(-1) : dateStr(0)
    p.exception = { reason: EX_CYCLE[exIdx % EX_CYCLE.length], note: exIdx === 0 ? 'Called twice, phone switched off' : '', at: ago(yesterdayRun ? 18 : 2) }
    exIdx += 1
  } else if (p.status === D.OUT) {
    p.scheduledDate = dateStr(0)
  }
})

// Older runs, so the POD page has PODs that are several days old (aging buckets, submitted to client).
const drs195 = run('mh-whitefield-depot', 'DRS-195', [[D.DELIVERED], [D.DELIVERED], [D.DELIVERED], [D.DELIVERED]])
const drs190 = run('mh-andheri-depot', 'DRS-190', [[D.DELIVERED], [D.DELIVERED], [D.DELIVERED], [D.DELIVERED], [D.DELIVERED]])
;[[drs195, 2], [drs190, 4]].forEach(([parcels, days]) => parcels.forEach((p, i) => {
  p.scheduledDate = dateStr(-days)
  p.pod = {
    mode: POD_MODES[(i + days) % POD_MODES.length], at: ago(days * 24 - (i % 4)), receiver: p.consignee.contact || p.consignee.name,
    relation: i % 3 === 0 ? 'Security / reception' : 'Self', geoOk: true, status: 'captured',
  }
  if (p.pod.mode === 'ePOD (OTP)') p.pod.otp = String(2000 + ((i * 517) % 7999))
}))

// ---------- POD lifecycle ----------
// Delivered parcel → POD missing (captain has not uploaded) → pending sync → received → accepted/rejected → submitted to client.
export const POD_REJECT_REASONS = ['Signature not clear', 'Photo blurred or parcel not visible', 'Receiver name missing', 'Wrong consignee stamp', 'Location far from address']
export const POD_SUBMIT_MODES = ['Courier', 'Email', 'Client portal']
const deliveredParcels = PARCELS_SEED.filter((p) => p.status === D.DELIVERED)
deliveredParcels.forEach((p, k) => {
  p.deliveredAt = p.pod.at
  if (k % 7 === 2) { p.pod = null; return }
  p.pod.codCollected = p.cod ? (k % 13 === 5 ? p.cod - 240 : p.cod) : 0
  p.pod.review = 'unreviewed'
  if (p.pod.status === 'pending') return
  const ageDays = Math.floor((NOW - p.pod.at) / DAY)
  if (k % 11 === 4) {
    p.pod.review = 'rejected'
    p.pod.rejection = { reason: POD_REJECT_REASONS[k % POD_REJECT_REASONS.length], by: 'Finance Ops', at: p.pod.at + 3 * HOUR }
  } else if (ageDays >= 2 || (ageDays >= 1 && k % 2 === 0)) {
    p.pod.review = 'accepted'
    p.pod.reviewedAt = p.pod.at + 4 * HOUR
    if (ageDays >= 2) p.pod.submission = { mode: POD_SUBMIT_MODES[k % 3], ref: `SUB-${4100 + k}`, at: p.pod.at + 30 * HOUR }
  }
})
// Make sure the oldest runs show the aging buckets: missing and pending sync at 4 days, missing at 2 days.
drs190[0].pod = null
drs190[1].pod = { ...drs190[1].pod, status: 'pending', geoOk: false, review: 'unreviewed', codCollected: 0, submission: undefined, rejection: undefined }
drs195[0].pod = null

export const podStage = (p) => {
  if (!p.pod) return 'missing'
  if (p.pod.status === 'pending') return 'sync'
  if (p.pod.review === 'rejected') return 'rejected'
  if (p.pod.submission) return 'submitted'
  return p.pod.review === 'accepted' ? 'accepted' : 'received'
}
export const POD_STAGE_LABEL = { missing: 'POD not uploaded', sync: 'Pending sync', received: 'Received · to review', accepted: 'Accepted', rejected: 'Rejected', submitted: 'Submitted to client' }
export const POD_STAGE_BADGE = {
  missing: 'bg-red-50 text-red-700', sync: 'bg-amber-50 text-amber-700', received: 'bg-sky-50 text-sky-700',
  accepted: 'bg-emerald-50 text-emerald-700', rejected: 'bg-rose-50 text-rose-700', submitted: 'bg-slate-100 text-slate-600',
}
export const podAgeDays = (p) => Math.floor((Date.now() - p.deliveredAt) / DAY)
export const codShort = (p) => (p.pod && p.cod ? Math.max(0, p.cod - (p.pod.codCollected ?? p.cod)) : 0)

const byId = (id) => PARCELS_SEED.find((x) => x.id === id)
export function reviewPod(parcelIds, decision, reason = '') {
  parcelIds.forEach((id) => {
    const p = byId(id)
    if (!p?.pod) return
    if (decision === 'accept') { p.pod.review = 'accepted'; p.pod.reviewedAt = Date.now(); delete p.pod.rejection }
    else { p.pod.review = 'rejected'; p.pod.rejection = { reason, by: 'Finance Ops', at: Date.now() } }
  })
}
export function submitPods(parcelIds, { mode, ref }) {
  parcelIds.forEach((id) => {
    const p = byId(id)
    if (p?.pod && p.pod.review === 'accepted') p.pod.submission = { mode, ref, at: Date.now() }
  })
}
export function chasePod(parcelIds) {
  parcelIds.forEach((id) => { const p = byId(id); if (p) p.podChasedAt = Date.now() })
}

// ---------- DRS (Delivery Run Sheet) ----------
export const DRS_STATUS = { GENERATED: 'generated', IN_PROGRESS: 'in_progress', COMPLETED: 'completed' }

const fleetById = (id) => DELIVERY_FLEET.find((v) => v.id === id)
const mkDrs = (id, hubName, vehicleId, parcels, status, hoursAgoGenerated) => ({
  id,
  hubName,
  vehicleId,
  vehicleLabel: vehicleLabel(fleetById(vehicleId)),
  driverName: fleetById(vehicleId)?.driverName ?? null,
  parcelIds: parcels.map((p) => p.id),
  status,
  generatedAt: hoursAgoGenerated < 1 ? 'Just now' : hoursAgoGenerated < 24 ? `${Math.round(hoursAgoGenerated)} hours ago` : `${Math.round(hoursAgoGenerated / 24)} day ago`,
})

export const DRS_SEED = [
  mkDrs('DRS-204', 'Udyog Vihar Yard', 'DV-08', drs204, DRS_STATUS.COMPLETED, 7),
  mkDrs('DRS-203', 'Mundka Depot', 'DV-06', drs203, DRS_STATUS.GENERATED, 1),
  mkDrs('DRS-202', 'Whitefield Depot', 'DV-03', drs202, DRS_STATUS.IN_PROGRESS, 4),
  mkDrs('DRS-201', 'Andheri Depot', 'DV-02', drs201, DRS_STATUS.IN_PROGRESS, 5),
  mkDrs('DRS-200', 'Andheri Depot', 'DV-01', drs200, DRS_STATUS.COMPLETED, 26),
  mkDrs('DRS-199', 'Whitefield Depot', 'DV-04', drs199, DRS_STATUS.COMPLETED, 27),
  mkDrs('DRS-195', 'Whitefield Depot', 'DV-04', drs195, DRS_STATUS.COMPLETED, 52),
  mkDrs('DRS-190', 'Andheri Depot', 'DV-01', drs190, DRS_STATUS.COMPLETED, 100),
]

let drsSeq = 205
const nextDrsId = () => `DRS-${drsSeq++}`

// A hub needs a minimum number of waiting parcels before a run is suggested —
// sending a vehicle out for 1–3 parcels isn't efficient. Below this they just
// wait in Unassigned Parcels until more arrive.
export const MIN_PARCELS_TO_SUGGEST = 4
// A run is capped by the vehicle's capacity AND by how many stops a captain can finish in a shift.
export const MAX_STOPS_PER_DRS = 6

const availableVehicles = () => DELIVERY_FLEET.filter((v) => v.status === DELIVERY_VEHICLE_STATUS.AVAILABLE)

// Stops are ordered by pincode (same pincode ≈ same area) then by promised slot, so a run is a sensible loop.
const stopOrder = (a, b) =>
  a.consignee.pincode.localeCompare(b.consignee.pincode) || (a.scheduledTime || '').localeCompare(b.scheduledTime || '')

// One suggested draft per (Mini Hub, vehicle) chunk. Breached / priority parcels are packed first.
// If every nearby vehicle is already used, the leftover chunk gets a "no vehicle" draft the supervisor must resolve.
export function suggestDrsGroups(parcels) {
  const ready = parcels.filter((p) => p.status === DELIVERY_STATUS.AT_HUB)
  const used = new Set()
  const groups = []
  let tempSeq = 1

  MINI_HUBS.forEach((hub) => {
    const hubParcels = ready.filter((p) => p.hubId === hub.id)
    if (hubParcels.length < MIN_PARCELS_TO_SUGGEST) return
    const urgent = (p) => (p.scheduledDate < dateStr(0) ? 0 : p.type === DELIVERY_TYPE.PRIORITY ? 1 : 2)
    let remaining = [...hubParcels].sort((a, b) => urgent(a) - urgent(b) || a.scheduledDate.localeCompare(b.scheduledDate))

    const candidates = [
      ...availableVehicles().filter((v) => v.city === hub.city && !used.has(v.id)),
      ...availableVehicles().filter((v) => v.city !== hub.city && !used.has(v.id)),
    ]
    while (remaining.length) {
      const vehicle = candidates.find((v) => !used.has(v.id))
      const cap = vehicle?.capacityKg ?? Infinity
      const chunk = []
      let kg = 0
      remaining = remaining.filter((p) => {
        if (chunk.length < MAX_STOPS_PER_DRS && (kg + p.weightKg <= cap || chunk.length === 0)) {
          chunk.push(p)
          kg += p.weightKg
          return false
        }
        return true
      })
      if (vehicle) used.add(vehicle.id)
      groups.push({
        tempId: `draft-${tempSeq++}`,
        hubId: hub.id,
        hubName: hub.name,
        hubCity: hub.city,
        vehicleId: vehicle?.id ?? null,
        parcelIds: chunk.sort(stopOrder).map((p) => p.id),
        totalEstWeightKg: kg,
      })
    }
  })
  return groups
}

export const sortStops = (parcels) => [...parcels].sort(stopOrder)

// Reassigns the vehicle (and its captain) on an already-generated DRS.
export function updateDrsVehicle(drsId, vehicleId) {
  const drs = DRS_SEED.find((r) => r.id === drsId)
  if (!drs) return null
  const v = fleetById(vehicleId)
  drs.vehicleId = vehicleId
  drs.vehicleLabel = vehicleLabel(v)
  drs.driverName = v?.driverName ?? null
  return drs
}

// Finalizes one draft into a real DRS — marks every parcel DRS assigned.
export function generateDrs({ hubName, vehicleId, parcelIds }) {
  const id = nextDrsId()
  const v = fleetById(vehicleId)
  const drs = { id, hubName, vehicleId, vehicleLabel: vehicleLabel(v), driverName: v?.driverName ?? null, parcelIds, status: DRS_STATUS.GENERATED, generatedAt: 'Just now' }
  DRS_SEED.unshift(drs)
  parcelIds.forEach((pid) => {
    const p = PARCELS_SEED.find((x) => x.id === pid)
    if (p) { p.status = DELIVERY_STATUS.ASSIGNED; p.drsId = id }
  })
  return drs
}

// ---------- Actions on a parcel (dashboard drawer / Create Delivery Order) ----------
const parcelById = (id) => PARCELS_SEED.find((p) => p.id === id)

// Ops re-attempts an exception: back to the Ready-for-delivery pool on a new date.
export function reattemptParcel(parcelId, { date, slot = '', note = '' } = {}) {
  const p = parcelById(parcelId)
  if (!p) return null
  p.status = DELIVERY_STATUS.AT_HUB
  p.drsId = null
  p.type = DELIVERY_TYPE.REATTEMPT
  p.scheduledDate = date || dateStr(1)
  p.scheduledTime = slot
  p.exception = { ...p.exception, resolution: 'Re-attempt', resolutionNote: note }
  return p
}

export function returnParcelToOrigin(parcelId) {
  const p = parcelById(parcelId)
  if (!p) return null
  p.status = DELIVERY_STATUS.RETURNING
  p.exception = { ...p.exception, resolution: 'Return to origin' }
  return p
}

// Create Delivery Order — books / changes the last-mile delivery plan of a parcel that is at a hub.
export function saveDeliveryRequest(parcelId, { type, scheduledDate, scheduledTime, consignee, cod, instructions }) {
  const p = parcelById(parcelId)
  if (!p) return null
  if (p.status === DELIVERY_STATUS.EXCEPTION) { p.status = DELIVERY_STATUS.AT_HUB; p.drsId = null }
  p.type = type
  p.scheduledDate = scheduledDate
  p.scheduledTime = scheduledTime
  p.consignee = { ...p.consignee, ...consignee }
  p.cod = Number(cod) || 0
  p.instructions = instructions
  p.requestedAt = Date.now()
  return p
}

export const todayDate = () => dateStr(0)
export const offsetDate = dateStr
