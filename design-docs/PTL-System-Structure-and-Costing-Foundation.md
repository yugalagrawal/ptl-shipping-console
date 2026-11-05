# FLOW (PTL) — System Structure & Costing Module Foundation

Status: draft v1, 2026-10-07. Written from the code in `main`, not from the CEO discussion. Sections marked **[CEO input needed]** are where your discussion notes go.

---

## 1. Repositories / folders

| Product | Path | Stack |
|---|---|---|
| Web Console (FLOW portal) | `/Users/lt-yugal-agarwal/PTL-Console` | React 19, Vite, Tailwind, React Router. Prototype with mocked data |
| Mobile App (PTL APP) | `/Users/lt-yugal-agarwal/PTL-Console/PTL APP` | Same stack, rendered in a phone shell. Nested, with its own package.json |

Web Console layout (`src/`): `pages/` (screens by module), `components/` (shared UI, modals), `data/` (all mock data and business logic), `context/AuthContext.jsx`, `utils/`. Design docs sit in `design-docs/`.

App layout (`PTL APP/src/`): `pages/` (Login, Home, PickupDetail, ScanPackage, PrintLabels, DocketReview, MiniHubScan, Route, Exceptions, Profile…), `components/` (BottomNav, Drawer, PhoneShell…), `data/` (awb, directory, prs, session).

## 2. Web Console modules (nav in `src/data/modules.js`)

| Module | Screens |
|---|---|
| Birdview | Dashboard |
| Client Module | Onboarding, Approvals, My Clients, Client Pricing, Configuration, Email Logs, Prospects |
| Partner Module | Onboarding, Approvals, My Partners, Configuration, Email Logs, Prospects |
| Pickup Module | Create Pickup, Pickup Dashboard, PRS (Pickup Run Sheet) |
| Docket Module | Create Docket, Docket Dashboard, E-way Bill Console |
| Trip Module | Routing Simulator, Trip Tracking, Past Trips, Analytics |
| Supply & Fleet | Fleet & Vendor Roster, Truck Assignment |
| Warehouse / Hub Ops | Hub operations |
| Network Simulator | Route & Cost Simulator, Freight Calculator |
| Finance Management | MIS, Invoicing, Collections, Analytics |
| **Costing Module** | Cost Overview, Forecast & What-if |
| Master Module | Geography Master, Location Master, Logistics Ladder, Consignor/Consignee |
| Logic Engine | Client Attributes, Supply-Demand, Route Planning, Prioritization (concept pages) |
| User Module | Access Management, User Relations, My Profile |

Module keys double as permission keys (`data/permissions.js`, `data/users.js`).

## 3. Core lifecycle

Client onboarded (rate card + tier) → **Pickup** created → pickup run sheet → App: scan packages → **Docket (AWB)** with labels → Mini Hub scan → **Trip** (multi-leg: First Mile / Middle Mile / Last Mile) → delivery/POD → **Invoice** → Collections. Costing sits across the whole chain: each stage incurs a cost head.

## 4. Pricing (revenue side) — what exists today

- `data/pricing.js`: zone-to-zone standard rate matrix, tier discounts (Bronze 0 / Silver 5 / Gold 10 / Platinum 15 %), tier → delivery priority (P0–P3), volumetric factor (1 CFT = 6 kg), standard and additional charges.
- Charge rule types: flat per AWB, per kg, % of freight, % of COD, max-of, min-of, actuals.
- Standard charges: Docket, FOV, ODA (higher of ₹/kg or ₹/AWB), FSC 15 %, RTO 50 %, COD 1.5 %, Mathadi (actuals), minimum chargeable weight 25 kg, GST 18 % (locked).
- `data/docketPricing.js`: `priceDocket()` computes chargeable weight (max of actual and volumetric), basic freight, fuel surcharge, ROV, ODA, handling, door pickup/delivery, then GST.
- `data/rateCards.js`: per-client rate cards. `FreightCalculator` and `RouteCostSimulator` are the quoting tools.

## 5. Costing Module (cost side) — what exists today

Files: `src/data/costing.js` (model and maths), `src/pages/costing/` (CostOverview, CostForecast, charts, InfoTip).

**Purpose:** cost-to-serve across the PTL network for business / CEO review.

**Cost heads (8):**

| Head | Type |
|---|---|
| First mile (pickup) | variable |
| Line haul (hub-to-hub) | variable |
| Hub & Mini Hub handling | variable |
| Last mile (delivery) | variable |
| Claims & damages | variable |
| Facility rent & utilities | fixed |
| Manpower & overheads | fixed |
| Technology & other | fixed |

**Model:** variable heads = dockets × ₹/docket (unit cost drifts with fuel, rider rates, ODA share); fixed heads = monthly ₹. History is 12 months (Oct-25 to Sep-26) with a festive peak and planted anomalies. **This is sample data. There is no real cost ledger yet.**

**Views:**
- Cost Overview: total cost, cost per docket and per kg, margin vs revenue per docket, by head, drill-down Region → Hub → Lane, by Client, budget variance, auto-generated insights.
- Forecast & What-if: 6-month forecast, then scenario levers.

**Forecast engine:** per series, least-squares linear trend plus seasonal ratio-to-trend (shrunk 40 % toward 1 because only one year of data exists) for variable heads, and trend only for fixed heads. The band is ±1.28σ (about 80 %), widening with horizon.

**Scenario levers (planning assumptions, not measured elasticities):** volume (−20 to +40 %), diesel (−15 to +30 %), vendor/rider rate card, hub productivity, ODA share (pts), facility cost. Presets: Baseline, Diesel +12 %, Festive surge +25 %, Vendor renegotiation −6 %, Hub automation, Stress case.

**Allocation:** node cost = network total × volume share × per-head multiplier (long lanes load line haul, and so on), re-normalised so levels always add up to the total.

## 6. Gaps to close for a real costing module

1. **No cost ledger.** Replace the generated history with real inputs: vendor trip payouts (Trip + Fleet), rider payouts, hub rent/manpower (Warehouse), claims (Exceptions), tech.
2. **Cost per docket.** Allocate trip cost to dockets by weight or volume share at trip close, so each AWB carries actual cost against billed revenue.
3. **Margin per docket / client / lane.** Join revenue (pricing engine, Invoicing) with cost. MIS already exists as the finance rollup.
4. **Budget input.** Budget is currently synthetic; needs a planning screen.
5. **Hub and lane cost masters.** Align `HUBS` / `LANES` in `costing.js` with the Location Master and Logistics Ladder.
6. **Vendor rate cards** for outsourced trucks and riders (supply side), the mirror of client rate cards.

## 7. Costing foundation — [CEO input needed]

Fill from the discussion:
- Business goals for costing
- Approach / decisions made
- Data needs
- Fit with quotes, trips, invoicing
- Constraints and priorities (real-time vs batch, accuracy, scale)

## 8. App (PTL APP) in one line

Partner-facing mobile flow: Login → Home → Pickup detail → Scan packages → Print labels → Docket review → Picked up → Mini Hub scan, plus Exceptions and Profile. It feeds the docket and weight data the costing module will allocate against.
