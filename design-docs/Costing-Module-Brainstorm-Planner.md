# Costing Module: Brainstorm Planner

Purpose: start the discussion. Goals first (as metrics), then data, then design, then how it fits FLOW.
Items marked **❓** are decisions for the room.

---

## 1. Introduction
- We have competitor intelligence: pricing matrices, TAT matrices, hub networks and capacity.
- We have our own pricing matrix, but we can't see our true cost behind each price.
- We want an in-house **costing system** that measures our real cost at every leg and every cell, and compares it with the market.
- It lives inside FLOW (web console, fed by the PTL app), so cost is computed from live operations instead of spreadsheets.

## 2. Problem Statement
- Prices are set without a cost floor per lane (origin → destination cell).
- We can't say where we win or lose against competitors, or why.
- We don't know where to take market share, where to invest, where to outsource, or where a new hub pays back.
- Costs are scattered: vendor payouts, rider payouts, hub rent, manpower, working capital, claims.
- Competitor regions and zones are defined differently from ours, so comparison is hard.

## 3. Vision
> One cost-to-serve engine that tells us, for every lane cell: what it costs us, what the market charges, what the market's TAT is, and the best move (reprice, invest, outsource, add hub, or exit).

## 4. Goals as Metrics

| # | Goal | Metric / output |
|---|---|---|
| G1 | Know true cost per cell | Cost per kg and per docket by lane cell, split by leg (FM, LH, hub, LM) |
| G2 | Optimise our pricing matrix | Margin % per cell, with the price floor and recommended price per cell |
| G3 | Find market-share opportunity | Price index vs competitor per cell (ours ÷ theirs) with TAT gap, giving a "can undercut and still earn X%" flag |
| G4 | Find where we have the edge | Cells where cost is below competitor price by more than the target margin, and where our TAT is faster |
| G5 | Make-or-buy (outsource) | In-house cost vs best outsourced or vendor rate per leg and cell, with a crossover volume |
| G6 | Hub placement and investment | Payback, break-even volume and cost-per-kg change from adding or upgrading a hub |
| G7 | Volume economics | Cost curve vs volume (fixed cost absorption), utilisation %, and the volume needed for target margin |
| G8 | Budget and forecast | Budget vs actual variance by head, with a forecast and what-if |
| G9 | Cash and working capital | Cost of credit (days sales outstanding × rate) per client and cell, so net margin is reported after financing |

## 5. Cost Structure (every leg, every head)

**Variable (per docket / kg / km / trip):**
- **First mile:** rider or vehicle cost per pickup, waiting time, failed pickups, packaging and labels, and pickup-partner commission.
- **Line haul / middle mile:** vehicle cost per trip (type, km, hire vs owned), fuel, tolls, driver, loading utilisation %, empty-return share, and vendor markup.
- **Hub and Mini Hub handling:** loading and unloading (mathadi), sorting, scanning, labour per kg, storage, and re-handling on exceptions.
- **Last mile:** rider or vehicle cost per delivery, drop density, attempts per delivery, ODA surcharge cost, and appointment or COD handling.
- **Reverse and exceptions:** RTO, reattempts, claims, damages, shortage, penalties.
- **Compliance:** e-way bill, insurance (FOV), GST leakage.

**Fixed (per month, allocated by volume or space):**
- Facility rent, utilities and maintenance.
- Manpower: hub, ops, support, management.
- Owned fleet: depreciation, EMI, insurance, permits.
- Technology, admin and sales overheads.

**Financial:**
- Working capital: DSO on receivables, advance paid to vendors and COD float, converted to a ₹ cost of capital.
- Bad debt provision.

## 6. Data Needed

| Data | Source today | Gap |
|---|---|---|
| **Competitor price matrix** (per kg, per region pair, slabs, surcharges) | Offline sheets | Import template + region mapping |
| **Competitor TAT matrix** | Offline sheets | Same |
| **Competitor network** (hubs, capacity, coverage) | Offline | Import template |
| **Region mapping** (their regions → our pincode / zone / Logistics Ladder) | Logistics Ladder, Geography Master | Crosswalk table per competitor |
| Our price matrix, tiers, charges | Client Pricing, `pricing.js` | Built |
| Dockets (weight, volume, pincodes, ODA, COD) | Docket module and app scans | Built |
| Trips and vehicle (type, km, load, route) | Trip and Fleet modules | Per-trip cost not captured |
| Vendor and rider payouts | Fleet roster, vendor invoices | Needs ledger plus vendor rate cards |
| Hub cost (rent, manpower, throughput) | Warehouse / Hub Ops | Needs monthly cost inputs |
| Exceptions and claims | App Exceptions | Cost value not captured |
| Invoices, collections, DSO | Finance module | Join to docket |
| Budget | none | Needs planning screen |

## 7. Design of the In-house Costing Module

### 7.1 Principles
- Costs are **captured at source** (trip close, payout approval, monthly hub inputs) and not re-typed.
- **Standard cost plus actual cost** are both held: standard for quoting and planning, actual for variance.
- Everything rolls up on one spine: **docket → trip leg → lane cell → hub → region → network**.
- Competitor data is **first-class**, normalised into our region and cell definitions.

### 7.2 Building blocks
1. **Cost Ledger:** one row per cost event (head, leg, amount, date, trip / hub / docket reference, actual vs standard).
2. **Rate Masters:** vendor, vehicle, rider and hub standard-cost cards (the mirror of client rate cards).
3. **Allocation Engine:** splits trip and hub cost down to dockets by weight, volume or drops, then rolls up.
4. **Cell Economics:** per lane cell: volume, cost, price, margin, TAT, utilisation.
5. **Competitor Benchmark:** imported matrices plus the region crosswalk give price and TAT index per cell.
6. **Decision Engine:** rule-based flags (reprice, undercut, outsource, add hub, exit) with the numbers behind each.
7. **Simulator:** what-if on price, volume, hub, vendor rate, diesel and ODA share (partly built).
8. **Budget and Forecast:** built on sample data, to be fed from the ledger.

### 7.3 Screens
- **Cell Map:** a heat map of lane cells showing margin and price index vs competitor.
- **Cost Explorer:** drill from network to region, hub, lane and docket (built, on sample data).
- **Benchmark:** our price and TAT vs each competitor per cell.
- **Make-or-Buy:** in-house vs outsource per leg and cell, with break-even volume.
- **Hub Investment Planner:** new or upgraded hub scenarios with payback.
- **Pricing Optimiser:** recommended price per cell, with the impact on volume and margin.
- **Data inputs:** competitor import, cost inputs, vendor and hub rate cards, budget.

## 8. Fit in FLOW
- **Web Console:** a Costing module (exists in a basic form) holding the new screens above. The Network Simulator and Client Pricing stay as the quoting tools and read the cost floor from the Costing module.
- **PTL App:** adds no costing UI. It improves the data that costing depends on: accurate weight and volume at scan, exception reasons with value, and trip and vehicle data at hand-over.
- **Trip and Fleet modules:** capture the cost at trip close (vehicle, km, payout) and hand it to the ledger.
- **Finance (MIS, Invoicing, Collections):** supplies revenue and DSO, and receives margin per docket.
- **Master Module:** Logistics Ladder and Geography Master become the crosswalk spine for competitor regions.
- **Permissions:** costing is a restricted module (leadership and finance).

## 9. Phased Plan

| Phase | Scope | Outcome |
|---|---|---|
| 0 | Agree goals, metrics and definitions in this discussion | Locked scope |
| 1 | **Competitor data foundation:** import templates, region crosswalk, price and TAT index per cell | Benchmark view and an answer to "where are we cheap or dear?" |
| 2 | **Standard cost model:** vendor, hub and rider rate masters, so a cost per cell is estimated without live data | Margin per cell, price floor, make-or-buy |
| 3 | **Actual cost ledger:** capture from trips, payouts and hubs, and allocate to dockets | Real margin and variance |
| 4 | **Decision engine and optimiser:** flags and recommendations, hub investment planner | Actionable "where and how" |
| 5 | **Forecast and budget on live data** | Planning loop |

Starting with Phase 1 and 2 gives value before any live cost data exists.

## 10. Questions for the Discussion

**Goals and use**
1. Is the first priority pricing optimisation, share-taking, make-or-buy or hub investment?
2. Who uses it: CEO, pricing, ops or finance?
3. How often will pricing be revised using it: monthly or quarterly?

**Competitors**
4. Which competitors, and how many regions or zones does each define?
5. How do we map their regions to our pincodes or zones: by pincode lists or by region names?
6. How fresh is the competitor data and who updates it?
7. Do we compare list price or net price after discounts and surcharges?

**Cost definition**
8. Cost basis: actual, standard or both?
9. How do we allocate shared fixed cost (hubs, manpower) to cells?
10. What is the cost unit: per kg, per docket, or per cubic foot?
11. Do we include working capital and bad debt in the margin?

**Decisions**
12. What margin target defines "good", and does it vary by client tier?
13. How do we decide when to undercut: by margin floor, volume upside or both?
14. Outsource rule: below which volume or above which cost gap?
15. Hub payback hurdle: how many months?

**Build**
16. Who owns monthly cost inputs until integrations exist?
17. Do we need per-docket accuracy, or lane and cell level is enough for v1?
18. Real-time or monthly batch?
