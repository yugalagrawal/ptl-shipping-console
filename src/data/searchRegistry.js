// Static master-search index. Every entry carries `permissionKey` — the same
// key checked against a logged-in user's `permissions` list (data/users.js).
// `permissionKey: null` means visible to everyone. Items are never filtered
// out of results for lack of permission — MasterSearch shows them dimmed
// and locked instead, so people can discover what exists even if they can't
// open it yet.

export const KIND_ORDER = ['nav', 'tab', 'logic', 'action']

export const KIND_LABELS = {
  nav: 'Pages',
  tab: 'Sections',
  logic: 'Logic Engine',
  action: 'Actions',
}

export const KIND_BADGE = {
  nav: { label: 'Page', className: 'bg-slate-100 text-slate-500' },
  tab: { label: 'Section', className: 'bg-sky-50 text-sky-600' },
  logic: { label: 'Rule', className: 'bg-violet-50 text-violet-600' },
  action: { label: 'Action', className: 'bg-brand-orange/10 text-brand-orange-dark' },
}

export const SEARCH_REGISTRY = [
  // ---- Pages (top-level nav) ----
  { id: 'nav-dashboard', kind: 'nav', title: 'Birdview', subtitle: 'Live network overview', path: '/', permissionKey: 'dashboard', icon: 'dashboard' },
  { id: 'nav-logic', kind: 'nav', title: 'Logic Engine', subtitle: 'The rules that steer every other module', path: '/logic-engine', permissionKey: 'logic-engine', icon: 'logic' },
  { id: 'tab-access-management', kind: 'tab', title: 'Access Management', subtitle: 'User Module — roles, function-level permissions and city access for the LT Team login', path: '/user-module/access-management', permissionKey: 'access-management', icon: 'shield' },
  { id: 'tab-user-relations', kind: 'tab', title: 'User Management', subtitle: 'User Module — map reportees to managers and delegate access', path: '/user-module/user-relations', permissionKey: 'user-relations', icon: 'onboarding' },
  { id: 'tab-user-hierarchy', kind: 'tab', title: 'User Relations', subtitle: 'User Module — who reports to whom at LetsTransport, partners and clients', path: '/user-module/user-hierarchy', permissionKey: null, icon: 'onboarding' },
  { id: 'tab-my-profile', kind: 'tab', title: 'My Profile', subtitle: 'User Module — your own identity, reporting line and access', path: '/user-module/my-profile', permissionKey: null, icon: 'user' },
  { id: 'nav-system-info', kind: 'nav', title: 'System Info', subtitle: 'Read-only reference — how every module connects', path: '/system-info', permissionKey: 'system-info', icon: 'info' },

  // ---- Sections (sub-pages under Client Module / Trip / Finance Management) ----
  { id: 'tab-client-onboarding', kind: 'tab', title: 'Client Onboarding', subtitle: 'Client Module — create, draft and activate new clients', path: '/client-module/onboarding', permissionKey: 'client-onboarding', icon: 'onboarding' },
  { id: 'tab-client-approvals', kind: 'tab', title: 'Client Approvals', subtitle: 'Client Module — review and approve pricing before a client goes active', path: '/client-module/approvals', permissionKey: 'client-approvals', icon: 'approve' },
  { id: 'tab-client-directory', kind: 'tab', title: 'My Clients', subtitle: 'Client Module — roster of activated clients ready to book against', path: '/client-module/active-clients', permissionKey: 'client-directory', icon: 'building' },
  { id: 'tab-client-pricing-configuration', kind: 'tab', title: 'Client Pricing', subtitle: 'Client Module — standard rate card and pricing configuration', path: '/client-module/pricing-configuration', permissionKey: 'client-pricing-configuration', icon: 'grid' },
  { id: 'tab-client-configuration', kind: 'tab', title: 'Client Configuration', subtitle: 'Client Module — per-client configuration, coming soon', path: '/client-module/client-configuration', permissionKey: 'client-configuration', icon: 'settings' },
  { id: 'tab-client-email-logs', kind: 'tab', title: 'Client Email Logs', subtitle: 'Client Module — search a client to read their full email conversation', path: '/client-module/email-logs', permissionKey: 'client-email-logs', icon: 'mail' },
  { id: 'tab-client-prospects', kind: 'tab', title: 'Client Prospects', subtitle: 'Client Module — sales exec lead registration, pipeline tracking and conversion metrics', path: '/client-module/prospects', permissionKey: 'client-prospects', icon: 'tag' },
  { id: 'tab-create-order', kind: 'tab', title: 'Create Pickup', subtitle: 'Pickup Module — book a pickup, generate its AWB, and schedule pickup', path: '/order-module/create-order', permissionKey: 'create-order', icon: 'order' },
  { id: 'tab-my-orders', kind: 'tab', title: 'Pickup Dashboard', subtitle: 'Pickup Module — search, filter and act on every pickup across the network', path: '/order-module/my-orders', permissionKey: 'my-orders', icon: 'grid' },
  { id: 'tab-quick-onboarding', kind: 'tab', title: 'Quick Onboarding', subtitle: 'Pickup Module — add a retail customer with minimum details and book a pickup right away', path: '/order-module/quick-onboarding', permissionKey: 'quick-onboarding', icon: 'onboarding' },
  { id: 'tab-prs', kind: 'tab', title: 'PRS (Pickup Run Sheet)', subtitle: 'Pickup Module — generate and track the pickup run sheet for field executives', path: '/order-module/prs', permissionKey: 'prs', icon: 'grid' },
  { id: 'tab-delivery-dashboard', kind: 'tab', title: 'Delivery Dashboard', subtitle: 'Delivery Module — parcels at the hub, out for delivery, delivered, and delivery exceptions', path: '/delivery-module/dashboard', permissionKey: 'delivery-dashboard', icon: 'grid' },
  { id: 'tab-create-delivery', kind: 'tab', title: 'Create Delivery Order', subtitle: 'Delivery Module — manually raise a delivery order for a parcel at its Mini Hub', path: '/delivery-module/create-request', permissionKey: 'create-delivery', icon: 'order' },
  { id: 'tab-drs', kind: 'tab', title: 'DRS (Delivery Run Sheet)', subtitle: 'Delivery Module — suggest, generate and track delivery run sheets for captains', path: '/delivery-module/drs', permissionKey: 'drs', icon: 'grid' },
  { id: 'tab-pod', kind: 'tab', title: 'POD (Proof of Delivery)', subtitle: 'Delivery Module — receipts captured at delivery', path: '/delivery-module/pod', permissionKey: 'pod', icon: 'file' },
  { id: 'tab-create-docket', kind: 'tab', title: 'Create Docket', subtitle: 'Docket Module', path: '/docket-module/create-docket', permissionKey: 'create-docket', icon: 'invoice' },
  { id: 'tab-docket-dashboard', kind: 'tab', title: 'Docket Dashboard', subtitle: 'Docket Module — track dockets raised from pickups, ready for trip', path: '/docket-module/dashboard', permissionKey: 'docket-dashboard', icon: 'grid' },
  { id: 'tab-eway-bill', kind: 'tab', title: 'E-way Bill Console', subtitle: 'Docket Module — generate, fetch and update e-way bills for clients and consignors', path: '/docket-module/eway-bill', permissionKey: 'eway-bill', icon: 'file' },
  { id: 'tab-docket-series', kind: 'tab', title: 'Docket Series', subtitle: 'Docket Module — docket number series per client, usage and what is next', path: '/docket-module/docket-series', permissionKey: 'docket-series', icon: 'invoice' },
  { id: 'tab-package-series', kind: 'tab', title: 'Package Series', subtitle: 'Docket Module — 12-digit parcel barcodes, automated and stock labels', path: '/docket-module/package-series', permissionKey: 'package-series', icon: 'tag' },
  { id: 'tab-routing-simulator', kind: 'tab', title: 'Routing Simulator', subtitle: 'Trip Module — aggregate orders by lane and build multi-leg trips', path: '/trip-management/routing-simulator', permissionKey: 'routing-simulator', icon: 'route' },
  { id: 'tab-tracking', kind: 'tab', title: 'Trip Tracking', subtitle: 'Trip Module — live manifest, vehicle location and exception alerts', path: '/trip-management/tracking', permissionKey: 'trip-tracking', icon: 'tracking' },
  { id: 'tab-past-trips', kind: 'tab', title: 'Past Trips', subtitle: 'Trip Module — completed manifests, POD and trip-level history', path: '/trip-management/past-trips', permissionKey: 'past-trips', icon: 'history' },
  { id: 'tab-trip-analytics', kind: 'tab', title: 'Trip Analytics', subtitle: 'Trip Module — on-time %, utilization, turnaround by lane and vendor', path: '/trip-management/analytics', permissionKey: 'trip-analytics', icon: 'analytics' },
  { id: 'tab-dispatch-overview', kind: 'tab', title: 'Dispatch Overview (New)', subtitle: 'Trip Module — docket stock at source mini hubs and the dispatch flow', path: '/trip-management/dispatch/overview', permissionKey: 'dispatch-overview', icon: 'trip' },
  { id: 'tab-dispatch-routes', kind: 'tab', title: 'Route Plan (New)', subtitle: 'Trip Module — routes planned from the source mini hub, leg by leg', path: '/trip-management/dispatch/routes', permissionKey: 'dispatch-routes', icon: 'trip' },
  { id: 'tab-dispatch-vehicles', kind: 'tab', title: 'Vehicle Plan (New)', subtitle: 'Trip Module — vehicle assigned for every leg, utilization and document checks', path: '/trip-management/dispatch/vehicles', permissionKey: 'dispatch-vehicles', icon: 'trip' },
  { id: 'tab-dispatch-manifests', kind: 'tab', title: 'Manifest Plan (New)', subtitle: 'Trip Module — manifests suggested by utilization', path: '/trip-management/dispatch/manifests', permissionKey: 'dispatch-manifests', icon: 'trip' },
  { id: 'tab-dispatch-thc', kind: 'tab', title: 'THC (New)', subtitle: 'Trip Module — Trip Hire Challan per vehicle with its manifests and CEWB', path: '/trip-management/dispatch/thc', permissionKey: 'dispatch-thc', icon: 'trip' },
  { id: 'tab-trip-ops-overview', kind: 'tab', title: 'Trip Ops · Overview', subtitle: 'Trip Module — Trip Ops 1A — stage counts, docket stock at hubs and hand-off from pickups', path: '/trip-management/trip-ops/overview', permissionKey: 'trip-ops-overview', icon: 'grid' },
  { id: 'tab-trip-route-pricing', kind: 'tab', title: 'Route & Pricing', subtitle: 'Trip Module — Plan the hub-to-hub route, pick a lane and price the trip', path: '/trip-management/trip-ops/route-pricing', permissionKey: 'trip-route-pricing', icon: 'route' },
  { id: 'tab-trip-vehicle', kind: 'tab', title: 'Vehicle Assign', subtitle: 'Trip Module — Assign vehicle, drivers and THC with document validation', path: '/trip-management/trip-ops/vehicle-assign', permissionKey: 'trip-vehicle', icon: 'trip' },
  { id: 'tab-trip-manifest', kind: 'tab', title: 'Manifest · To-Fro', subtitle: 'Trip Module — Build the to-fro manifest from docket stock at the hub', path: '/trip-management/trip-ops/manifest', permissionKey: 'trip-manifest', icon: 'file' },
  { id: 'tab-trip-cewb', kind: 'tab', title: 'CEWB', subtitle: 'Trip Module — Consolidated e-way bill for the manifest', path: '/trip-management/trip-ops/cewb', permissionKey: 'trip-cewb', icon: 'invoice' },
  { id: 'tab-trip-scan', kind: 'tab', title: 'Multi-stop Scan → Descan', subtitle: 'Trip Module — Scan at origin, descan at each pit-stop', path: '/trip-management/trip-ops/scan-descan', permissionKey: 'trip-scan', icon: 'tracking' },
  { id: 'tab-trip-arrival', kind: 'tab', title: 'Final Hub Arrival', subtitle: 'Trip Module — Arrive at the final hub, reconcile and close the trip', path: '/trip-management/trip-ops/final-arrival', permissionKey: 'trip-arrival', icon: 'history' },
  { id: 'tab-fleet-roster', kind: 'tab', title: 'Fleet & Vendor Roster', subtitle: 'Supply & Fleet Module — vendor fleet, owned assets, drivers and compliance', path: '/supply-fleet-module/fleet-roster', permissionKey: 'fleet-roster', icon: 'truck' },
  { id: 'tab-truck-assignment', kind: 'tab', title: 'Truck Assignment', subtitle: 'Supply & Fleet Module — auto-match trucks to pending AWBs', path: '/supply-fleet-module/truck-assignment', permissionKey: 'truck-assignment', icon: 'swap' },
  { id: 'nav-warehouse-hub-ops', kind: 'nav', title: 'Warehouse Module · Ops', subtitle: 'Pallet allotment, barcode/QR scanning and hub-level sorting logs', path: '/warehouse-module/ops', permissionKey: 'warehouse-hub-ops', icon: 'warehouse' },
  { id: 'tab-hub-cost-ledger', kind: 'tab', title: 'Warehouse Cost Ledger', subtitle: 'Warehouse Module — log fixed and variable warehouse costs', path: '/warehouse-module/hub-cost-ledger', permissionKey: 'hub-cost-ledger', icon: 'calculator' },
  { id: 'tab-route-cost-simulator', kind: 'tab', title: 'Route & Cost Simulator', subtitle: 'Network Simulator — pull hub/vehicle/service levers and see cost & transit', path: '/network-simulator/route-cost', permissionKey: 'route-cost-simulator', icon: 'route' },
  { id: 'tab-freight-calculator', kind: 'tab', title: 'Freight Calculator', subtitle: 'Network Simulator — estimate freight for any lane, tier and weight', path: '/network-simulator/freight-calculator', permissionKey: 'freight-calculator', icon: 'calculator' },
  { id: 'tab-mis', kind: 'tab', title: 'MIS', subtitle: 'Finance Management — freight cost allocation and margin, rolled up', path: '/finance-management/mis', permissionKey: 'mis', icon: 'mis' },
  { id: 'tab-invoicing', kind: 'tab', title: 'Invoicing', subtitle: 'Finance Management — client billing, invoice generation and dispatch', path: '/finance-management/invoicing', permissionKey: 'invoicing', icon: 'invoice' },
  { id: 'tab-collections', kind: 'tab', title: 'Collections', subtitle: 'Finance Management — receivables ageing and collection follow-up', path: '/finance-management/collections', permissionKey: 'collections', icon: 'collections' },
  { id: 'tab-finance-analytics', kind: 'tab', title: 'Finance Analytics', subtitle: 'Finance Management — revenue, margin and DSO trends over time', path: '/finance-management/analytics', permissionKey: 'finance-analytics', icon: 'analytics' },
  { id: 'tab-costing-concept', kind: 'tab', title: 'Concept 1', subtitle: 'Costing Module — what costing means in FLOW', path: '/costing-module/concept', permissionKey: 'costing-concept', icon: 'info' },
  { id: 'tab-costing-method-2', kind: 'tab', title: 'Concept 2', subtitle: 'Costing Module — Concept 2', path: '/costing-module/method-2', permissionKey: 'costing-method-2', icon: 'calculator' },
  { id: 'tab-costing-method-3', kind: 'tab', title: 'Level 1 Cost', subtitle: 'Costing Module — transport cost to docket', path: '/costing-module/method-3', permissionKey: 'costing-method-3', icon: 'calculator' },
  { id: 'tab-hub-cost-method', kind: 'tab', title: 'Level 2 Cost', subtitle: 'Costing Module — warehouse cost to docket', path: '/costing-module/hub-cost', permissionKey: 'hub-cost-method', icon: 'calculator' },
  { id: 'tab-net-cost', kind: 'tab', title: 'Level 3 Cost', subtitle: 'Costing Module — everything not attributed in Level 1 or Level 2', path: '/costing-module/net-cost', permissionKey: 'net-cost', icon: 'calculator' },
  { id: 'tab-finance-dashboard', kind: 'tab', title: 'Finance Dashboard', subtitle: 'Costing Module — gross revenue to Level 3 margin, lanes, clients, hubs and insights', path: '/costing-module/finance-dashboard', permissionKey: 'finance-dashboard', icon: 'analytics' },
  { id: 'tab-cost-overview', kind: 'tab', title: 'Cost Overview', subtitle: 'Costing Module — network cost by head, region, hub, lane and client vs budget', path: '/costing-module/overview', permissionKey: 'cost-overview', icon: 'analytics' },
  { id: 'tab-cost-forecast', kind: 'tab', title: 'Cost Forecast & What-if', subtitle: 'Costing Module — six-month cost forecast and scenario levers', path: '/costing-module/forecast', permissionKey: 'cost-forecast', icon: 'calculator' },

  // ---- Logic Engine concepts (no route of their own — all land on Logic Engine) ----
  { id: 'logic-client-attrs', kind: 'logic', title: 'Client Attributes', subtitle: 'Tiering, SLAs and special handling rules per client', path: '/logic-engine', permissionKey: 'logic-engine', icon: 'tag' },
  { id: 'logic-supply-demand', kind: 'logic', title: 'Supply-Demand', subtitle: 'Matching available capacity to booked demand by lane', path: '/logic-engine', permissionKey: 'logic-engine', icon: 'swap' },
  { id: 'logic-route-planning', kind: 'logic', title: 'Route Planning', subtitle: 'Hub network, lane sequencing and consolidation logic', path: '/logic-engine', permissionKey: 'logic-engine', icon: 'route' },
  { id: 'logic-prioritization', kind: 'logic', title: 'Prioritization', subtitle: 'What ships first when capacity is short', path: '/logic-engine', permissionKey: 'logic-engine', icon: 'flag' },

  // ---- Actions ----
  { id: 'action-new-client', kind: 'action', title: 'Create new client', subtitle: 'Start onboarding a client in the Client Module', path: '/client-module/onboarding/new', permissionKey: 'client-onboarding', icon: 'plus' },
  { id: 'action-new-order', kind: 'action', title: 'New pickup', subtitle: 'Start a booking in Pickup Module — Create Pickup', path: '/order-module/create-order', permissionKey: 'create-order', icon: 'plus' },
  { id: 'action-logout', kind: 'action', title: 'Log out', subtitle: 'End this session', path: null, permissionKey: null, icon: 'logout', run: 'logout' },
]

export function canAccess(item, can) {
  return item.permissionKey == null || can(item.permissionKey)
}

export function matchItem(item, query) {
  const q = query.trim().toLowerCase()
  if (!q) return true
  return (
    item.title.toLowerCase().includes(q) ||
    (item.subtitle || '').toLowerCase().includes(q) ||
    item.kind.toLowerCase().includes(q) ||
    (item.permissionKey || '').toLowerCase().includes(q)
  )
}
