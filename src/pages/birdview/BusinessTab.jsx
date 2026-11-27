import { useMemo, useState } from 'react'
import Icon from '../../components/Icon.jsx'
import MultiSelect from '../order/MultiSelect.jsx'
import {
  LEDGER, MONTHS, CLIENTS, MODES, REGIONS, HUBS, REV_LINES, COST_LINES, PERIODS,
  aggB, groupAgg, periodRows, fmtMoney,
} from '../../data/birdview.js'
import { C, th, td, inr2, pc, num, Seg, Panel, Kpi, Delta, TreeRow, BarList, MonthBars } from './ui.jsx'

const VIEWS = [['revenue', 'Revenue'], ['cost', 'Cost'], ['together', 'Together']]
const safe = (x, y) => (y ? x / y : 0)

function SortTh({ k, sort, setSort, children, className = '' }) {
  const on = sort.key === k
  return (
    <th className={`${th} cursor-pointer select-none ${on ? 'text-slate-800' : ''} ${className}`} onClick={() => setSort({ key: k, dir: on ? -sort.dir : -1 })}>
      {children}{on ? (sort.dir < 0 ? ' ↓' : ' ↑') : ''}
    </th>
  )
}
const sorted = (rows, sort) => [...rows].sort((a, b) => (a[sort.key] > b[sort.key] ? 1 : -1) * sort.dir)

export default function BusinessTab() {
  const [view, setView] = useState('revenue')
  const [period, setPeriod] = useState('m3')
  const [client, setClient] = useState([])
  const [region, setRegion] = useState([])
  const [mode, setMode] = useState([])
  const [q, setQ] = useState('')
  const [sort, setSort] = useState({ key: 'net', dir: -1 })

  const filtered = useMemo(() => LEDGER.filter((r) =>
    (!client.length || client.includes(r.client)) && (!region.length || region.includes(r.region)) && (!mode.length || mode.includes(r.mode))), [client, region, mode])
  const { cur, prev } = periodRows(filtered, period)
  const a = useMemo(() => aggB(cur), [cur])
  const p = useMemo(() => (prev ? aggB(prev) : null), [prev])
  const ql = q.trim().toLowerCase()
  const periodLabel = PERIODS.find((x) => x.key === period).label
  const anyFilter = client.length || region.length || mode.length || q

  const byClient = useMemo(() => groupAgg(cur, (r) => r.client).map((g) => ({ ...g, name: g.key, perKg: safe(g.net, g.kg), costKg: safe(g.cost, g.kg), margin: safe(g.m3, g.net), extraPct: safe(g.extras, g.gross), dedPct: safe(g.ded, g.gross) })), [cur])
  const byLane = useMemo(() => groupAgg(cur, (r) => r.lane).map((g) => ({ ...g, name: g.key, perKg: safe(g.net, g.kg), costKg: safe(g.cost, g.kg), margin: safe(g.m3, g.net) })), [cur])
  const byMode = useMemo(() => groupAgg(cur, (r) => r.mode).map((g) => ({ ...g, name: g.key, perKg: safe(g.net, g.kg), costKg: safe(g.cost, g.kg), margin: safe(g.m3, g.net) })), [cur])
  const byRegion = useMemo(() => groupAgg(cur, (r) => r.region).map((g) => ({ ...g, name: g.key, margin: safe(g.m3, g.net) })), [cur])
  const monthly = useMemo(() => MONTHS.map((_, mi) => aggB(filtered.filter((r) => r.mi === mi))), [filtered])
  const byHub = useMemo(() => {
    const m = new Map(HUBS.map((h) => [h.id, { name: h.name, l2: 0, kg: 0 }]))
    cur.forEach((r) => { [r.from, r.to].forEach((id) => { const h = m.get(id); h.l2 += (r.sort + r.stor) / 2; h.kg += r.kg / 2 }) })
    return [...m.values()].filter((h) => h.kg).map((h) => ({ k: h.name, v: h.l2, note: `${inr2(h.l2 / h.kg)}/kg` })).sort((x, y) => y.v - x.v)
  }, [cur])

  const matchName = (r) => !ql || r.name.toLowerCase().includes(ql)
  const clientRows = sorted(byClient.filter(matchName), sort)
  const laneRows = sorted(byLane.filter(matchName), { key: view === 'revenue' ? 'net' : view === 'cost' ? 'cost' : 'margin', dir: view === 'together' ? 1 : -1 })

  const reset = () => { setClient([]); setRegion([]); setMode([]); setQ('') }

  // ── Insights for the Together view ──
  const insights = useMemo(() => {
    const out = []
    const losing = byLane.filter((l) => l.m3 < 0).sort((x, y) => x.m3 - y.m3)
    if (losing.length) out.push({ tone: 'bad', t: `${losing.length} lane${losing.length > 1 ? 's lose' : ' loses'} money: ${losing.slice(0, 3).map((l) => l.name).join(', ')}`, d: `Together ${fmtMoney(losing.reduce((s, l) => s + l.m3, 0))}. On ${losing[0].name} cost is ${inr2(losing[0].costKg)}/kg against ${inr2(losing[0].perKg)}/kg earned.` })
    const cl = byClient.filter((c) => c.net > 0)
    const best = [...cl].sort((x, y) => y.margin - x.margin)[0]
    const worst = [...cl].sort((x, y) => x.margin - y.margin)[0]
    if (worst) out.push({ tone: worst.margin < 0.05 ? 'bad' : 'warn', t: `${worst.name} has the thinnest margin at ${pc(worst.margin)}`, d: `Deductions are ${pc(worst.dedPct)} of billing and cost to serve is ${inr2(worst.costKg)}/kg. Review its rate card.` })
    if (best) out.push({ tone: 'good', t: `${best.name} is the most profitable at ${pc(best.margin)}`, d: `On ${fmtMoney(best.net)} net revenue. Use its rate card as the benchmark.` })
    if (p) {
      const k = [['First mile', 'prs'], ['Mid mile', 'man'], ['Last mile', 'drs'], ['Sortation', 'sort'], ['Storage', 'stor']]
        .map(([l, key]) => ({ l, ch: safe(a[key], a.kg) - safe(p[key], p.kg), pr: safe(p[key], p.kg) })).sort((x, y) => y.ch - x.ch)[0]
      if (k && k.ch > 0) out.push({ tone: 'warn', t: `${k.l} cost per kg is up ${inr2(k.ch)} on the previous period`, d: `Now ${inr2(safe(a[COST_LINES.find((c) => c.label === k.l).key], a.kg))}/kg. Look at diesel, load factor and dwell for this line.` })
    }
    return out
  }, [byLane, byClient, a, p])

  const netMax = a.gross || 1
  const costMax = a.cost || 1

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <Seg value={view} onChange={setView} options={VIEWS} size="lg" />
        <div className="mx-1 hidden h-6 w-px bg-slate-200 sm:block" />
        <select value={period} onChange={(e) => setPeriod(e.target.value)} className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 focus:outline focus:outline-2 focus:outline-brand-orange/40">
          {PERIODS.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
        </select>
        <MultiSelect label="Client" value={client} onChange={setClient} options={CLIENTS.map((c) => ({ value: c.id, label: c.id }))} />
        <MultiSelect label="Region" value={region} onChange={setRegion} options={REGIONS.map((r) => ({ value: r, label: r }))} />
        <MultiSelect label="Mode" value={mode} onChange={setMode} options={MODES.map((m) => ({ value: m, label: m }))} />
        {anyFilter ? <button type="button" onClick={reset} className="text-xs font-medium text-slate-500 hover:text-slate-800">Clear filters</button> : null}
        <div className="relative ml-auto min-w-[220px] flex-1 sm:max-w-xs">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a client or lane in the tables"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-[13px] text-slate-800 placeholder:text-slate-400 focus:outline focus:outline-2 focus:outline-brand-orange/40" />
        </div>
      </div>
      <p className="text-xs text-slate-400">{periodLabel}{p ? ', compared with the previous equal period' : ''}. Demo values on the same ledger as the Finance Dashboard.</p>

      {a.d === 0 && <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center text-sm text-slate-400">Nothing booked for these filters.</div>}

      {a.d > 0 && view === 'revenue' && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Kpi dot={C.rev} label="Net revenue" value={fmtMoney(a.net)} sub="After deductions" delta={<Delta cur={a.net} prev={p?.net} />} />
            <Kpi label="Gross billed" value={fmtMoney(a.gross)} sub="Before deductions" delta={<Delta cur={a.gross} prev={p?.gross} />} />
            <Kpi label="Additional charges" value={fmtMoney(a.extras)} sub={`${pc(safe(a.extras, a.gross))} of gross billed`} delta={<Delta cur={safe(a.extras, a.gross)} prev={p ? safe(p.extras, p.gross) : null} points />} />
            <Kpi label="Deductions" value={fmtMoney(a.ded)} sub={`${pc(safe(a.ded, a.gross))} short-paid or claimed`} delta={<Delta cur={safe(a.ded, a.gross)} prev={p ? safe(p.ded, p.gross) : null} goodWhenUp={false} points />} />
            <Kpi label="Dockets" value={num(a.d)} sub={`${num(a.kg / 1000)} tonnes`} delta={<Delta cur={a.d} prev={p?.d} />} />
            <Kpi label="Net revenue per kg" value={inr2(safe(a.net, a.kg))} sub={`${inr2(safe(a.net, a.d))} per docket`} delta={<Delta cur={safe(a.net, a.kg)} prev={p ? safe(p.net, p.kg) : null} />} />
          </div>

          <Panel title="How net revenue builds up" sub="Net revenue is at the top. Below it: what is billed on a docket, what the client pays on top, and what is taken away again. Bars are sized against gross billed.">
            <TreeRow strong label="Net revenue" note="What we actually earn" value={fmtMoney(a.net)} share={a.net} max={netMax} color={C.rev} right={pc(safe(a.net, a.gross)) + ' of gross'} />
            <TreeRow depth={1} label="Gross billed" note="Everything invoiced to clients" value={fmtMoney(a.gross)} share={a.gross} max={netMax} color={C.rev} right="100%" />
            <TreeRow depth={2} label={REV_LINES[0].label} note={REV_LINES[0].note} value={fmtMoney(a.rv_freight)} share={a.rv_freight} max={netMax} color={C.rev} right={pc(safe(a.rv_freight, a.gross))} />
            <TreeRow depth={2} label="Additional charges" note="Booked on top of freight, can grow during the trip" value={fmtMoney(a.extras)} share={a.extras} max={netMax} color="#14b8a6" right={pc(safe(a.extras, a.gross))} />
            {REV_LINES.filter((l) => l.extra).map((l) => (
              <TreeRow key={l.key} depth={3} label={l.label} note={l.note} value={fmtMoney(a[`rv_${l.key}`])} share={a[`rv_${l.key}`]} max={netMax} color="#5eead4" right={pc(safe(a[`rv_${l.key}`], a.gross))} />
            ))}
            <TreeRow depth={1} sign="−" label="Deductions" note="Short-pay, damage and shortage claims, penalties" value={fmtMoney(a.ded)} share={a.ded} max={netMax} color={C.bad} right={pc(safe(a.ded, a.gross))} />
          </Panel>

          <Panel title="Revenue booked by client" sub="Who the revenue comes from. Click a client to focus the whole dashboard on it. Extras is additional charges as a share of what they are billed."
            right={<span className="text-xs text-slate-400">{clientRows.length} clients</span>}>
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[820px] border-collapse">
                <thead><tr>
                  <SortTh k="name" sort={sort} setSort={setSort}>Client</SortTh>
                  <SortTh k="d" sort={sort} setSort={setSort}>Dockets</SortTh>
                  <SortTh k="gross" sort={sort} setSort={setSort}>Gross billed</SortTh>
                  <SortTh k="extraPct" sort={sort} setSort={setSort}>Extras</SortTh>
                  <SortTh k="dedPct" sort={sort} setSort={setSort}>Deductions</SortTh>
                  <SortTh k="net" sort={sort} setSort={setSort}>Net revenue</SortTh>
                  <th className={th}>Share</th>
                  <SortTh k="perKg" sort={sort} setSort={setSort}>₹ / kg</SortTh>
                </tr></thead>
                <tbody>
                  {clientRows.map((r) => (
                    <tr key={r.name} onClick={() => setClient(client.length === 1 && client[0] === r.name ? [] : [r.name])} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50/70">
                      <td className={`${td} font-medium text-slate-900`}>{r.name}</td>
                      <td className={td}>{num(r.d)}</td>
                      <td className={td}>{fmtMoney(r.gross)}</td>
                      <td className={td}>{pc(r.extraPct)}</td>
                      <td className={`${td} ${r.dedPct > 0.04 ? 'font-medium text-rose-600' : ''}`}>{pc(r.dedPct)}</td>
                      <td className={`${td} font-medium text-slate-900`}>{fmtMoney(r.net)}</td>
                      <td className={`${td} w-40`}><div className="h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full" style={{ width: `${safe(r.net, a.net) * 100 * 3}%`, maxWidth: '100%', background: C.rev }} /></div><div className="mt-0.5 text-[11px] text-slate-400">{pc(safe(r.net, a.net))}</div></td>
                      <td className={td}>{inr2(r.perKg)}</td>
                    </tr>
                  ))}
                  {clientRows.length === 0 && <tr><td colSpan={8} className="px-6 py-8 text-center text-sm text-slate-400">No client matches.</td></tr>}
                </tbody>
              </table>
            </div>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-3">
            <Panel title="By transport mode" sub="Net revenue">
              <BarList fmt={fmtMoney} rows={byMode.sort((x, y) => y.net - x.net).map((g) => ({ k: g.name, v: g.net, note: inr2(g.perKg) + '/kg' }))} />
            </Panel>
            <Panel title="By region" sub="Where the dockets start">
              <BarList fmt={fmtMoney} rows={byRegion.sort((x, y) => y.net - x.net).map((g) => ({ k: g.name, v: g.net, note: pc(safe(g.net, a.net), 0) }))} />
            </Panel>
            <Panel title="Top lanes" sub="Net revenue, top 6">
              <BarList fmt={fmtMoney} rows={laneRows.slice(0, 6).map((g) => ({ k: g.name, v: g.net, note: inr2(g.perKg) + '/kg' }))} />
            </Panel>
          </div>

          <Panel title="Six-month trend" sub="Net revenue by month, split into base freight and additional charges. The period filter does not apply here.">
            <MonthBars months={MONTHS} fmt={fmtMoney}
              series={[{ label: 'Base freight (net of deductions)', values: monthly.map((m) => m.rv_freight - m.ded), color: C.rev }, { label: 'Additional charges', values: monthly.map((m) => m.extras), color: '#5eead4' }]} />
          </Panel>
        </>
      )}

      {a.d > 0 && view === 'cost' && (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Kpi dot={C.cost} label="Total cost" value={fmtMoney(a.cost)} sub="Level 1 + 2 + 3" delta={<Delta cur={a.cost} prev={p?.cost} goodWhenUp={false} />} />
            <Kpi label="Cost per kg" value={inr2(safe(a.cost, a.kg))} sub={`${inr2(safe(a.cost, a.d))} per docket`} delta={<Delta cur={safe(a.cost, a.kg)} prev={p ? safe(p.cost, p.kg) : null} goodWhenUp={false} />} />
            <Kpi dot={C.l1} label="Level 1 · movement" value={fmtMoney(a.l1)} sub={`${pc(safe(a.l1, a.cost), 0)} of cost`} delta={<Delta cur={a.l1} prev={p?.l1} goodWhenUp={false} />} />
            <Kpi dot={C.l2} label="Level 2 · hubs" value={fmtMoney(a.l2)} sub={`${pc(safe(a.l2, a.cost), 0)} of cost`} delta={<Delta cur={a.l2} prev={p?.l2} goodWhenUp={false} />} />
            <Kpi dot={C.l3} label="Level 3 · overheads" value={fmtMoney(a.l3)} sub={`${pc(safe(a.l3, a.cost), 0)} of cost`} delta={<Delta cur={a.l3} prev={p?.l3} goodWhenUp={false} />} />
            <Kpi label="Cost vs net revenue" value={pc(safe(a.cost, a.net), 0)} sub="Of every ₹100 earned" delta={<Delta cur={safe(a.cost, a.net)} prev={p ? safe(p.cost, p.net) : null} goodWhenUp={false} points />} />
          </div>

          <Panel title="Where the cost goes" sub="Cost is pushed down onto dockets by weight, as in the Costing Module. Read top down: total, the three levels, then the line inside each.">
            <TreeRow strong label="Total cost" note="Level 1 + Level 2 + Level 3" value={fmtMoney(a.cost)} share={a.cost} max={costMax} color={C.cost} right={`${inr2(safe(a.cost, a.kg))} / kg`} />
            {[1, 2, 3].map((lv) => {
              const lines = COST_LINES.filter((c) => c.level === lv)
              const tot = lines.reduce((s, c) => s + a[c.key], 0)
              const ptot = p ? lines.reduce((s, c) => s + p[c.key], 0) : null
              const color = lv === 1 ? C.l1 : lv === 2 ? C.l2 : C.l3
              return (
                <div key={lv}>
                  <TreeRow depth={1} label={lv === 1 ? 'Level 1 · Movement' : lv === 2 ? 'Level 2 · Hubs' : 'Level 3 · Overheads'} note={lv === 1 ? 'First, mid and last mile' : lv === 2 ? 'Sortation and storage' : 'Not tied to a warehouse'} value={fmtMoney(tot)} share={tot} max={costMax} color={color} right={`${inr2(safe(tot, a.kg))}/kg${ptot ? '' : ''}`} />
                  {lv !== 3 && lines.map((c) => (
                    <TreeRow key={c.key} depth={2} label={c.label} note={c.sub} value={fmtMoney(a[c.key])} share={a[c.key]} max={costMax} color={color} right={`${inr2(safe(a[c.key], a.kg))}/kg`} />
                  ))}
                </div>
              )
            })}
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Cost to serve by client" sub="Cost per kg, highest first. A client who costs more to serve than they pay per kg needs a new rate card.">
              <BarList color={C.cost} fmt={inr2} rows={byClient.filter(matchName).sort((x, y) => y.costKg - x.costKg).map((g) => ({ k: g.name, v: g.costKg, color: g.costKg > g.perKg ? C.bad : C.cost, note: g.costKg > g.perKg ? 'above revenue' : `${inr2(g.perKg)} earned` }))} />
            </Panel>
            <Panel title="Cost by transport mode" sub="Cost per kg">
              <BarList color={C.cost} fmt={inr2} rows={byMode.sort((x, y) => y.costKg - x.costKg).map((g) => ({ k: g.name, v: g.costKg, note: fmtMoney(g.cost) }))} />
            </Panel>
            <Panel title="Hub cost (Level 2)" sub="Each hub carries half of the warehouse cost of every lane it sits on. Note shows cost per kg handled.">
              <BarList color={C.l2} fmt={fmtMoney} rows={byHub} />
            </Panel>
            <Panel title="Most expensive lanes" sub="Cost per kg, top 6">
              <BarList color={C.cost} fmt={inr2} rows={sorted(byLane.filter(matchName), { key: 'costKg', dir: -1 }).slice(0, 6).map((g) => ({ k: g.name, v: g.costKg, note: fmtMoney(g.cost) }))} />
            </Panel>
          </div>

          <Panel title="Six-month trend" sub="Cost by level. The period filter does not apply here.">
            <MonthBars months={MONTHS} fmt={fmtMoney}
              series={[{ label: 'Level 1 · movement', values: monthly.map((m) => m.l1), color: C.l1 }, { label: 'Level 2 · hubs', values: monthly.map((m) => m.l2), color: C.l2 }, { label: 'Level 3 · overheads', values: monthly.map((m) => m.l3), color: C.l3 }]} />
          </Panel>
        </>
      )}

      {a.d > 0 && view === 'together' && (
        <>
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4">
            <div className="text-xs font-medium text-slate-500">How profit is worked out</div>
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-2 text-sm">
              {[
                ['Net revenue', fmtMoney(a.net), C.rev], ['−', null], ['Level 1', fmtMoney(a.l1), C.l1], ['−', null], ['Level 2', fmtMoney(a.l2), C.l2], ['−', null], ['Level 3', fmtMoney(a.l3), C.l3], ['=', null], ['Profit', fmtMoney(a.m3), a.m3 >= 0 ? C.ok : C.bad],
              ].map(([l, v, c], i) => v == null
                ? <span key={i} className="text-slate-400">{l}</span>
                : <span key={i} className="rounded-lg bg-slate-50 px-3 py-1.5"><span className="text-xs text-slate-500">{l}</span> <span className="ml-1 font-semibold tabular-nums" style={{ color: c }}>{v}</span></span>)}
            </div>
            <p className="mt-2 text-xs text-slate-400">Level 1 is first, mid and last mile. Level 2 is sortation and storage at the hubs. Level 3 is overhead outside the warehouse. All cost is shared onto dockets by charged weight.</p>
          </div>

          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
            <Kpi dot={C.rev} label="Net revenue" value={fmtMoney(a.net)} delta={<Delta cur={a.net} prev={p?.net} />} />
            <Kpi dot={C.cost} label="Total cost" value={fmtMoney(a.cost)} delta={<Delta cur={a.cost} prev={p?.cost} goodWhenUp={false} />} />
            <Kpi dot={a.m3 >= 0 ? C.ok : C.bad} label="Profit" value={fmtMoney(a.m3)} delta={<Delta cur={a.m3} prev={p?.m3} />} />
            <Kpi dot={a.m3 >= 0 ? C.ok : C.bad} label="Profit margin" value={pc(safe(a.m3, a.net))} sub="Profit ÷ net revenue" delta={<Delta cur={safe(a.m3, a.net)} prev={p ? safe(p.m3, p.net) : null} points />} />
            <Kpi label="Level 1 margin" value={pc(safe(a.m1, a.net))} sub="Before hub cost" delta={<Delta cur={safe(a.m1, a.net)} prev={p ? safe(p.m1, p.net) : null} points />} />
            <Kpi label="Profit per kg" value={inr2(safe(a.m3, a.kg))} sub={`${inr2(safe(a.m3, a.d))} per docket`} delta={<Delta cur={safe(a.m3, a.kg)} prev={p ? safe(p.m3, p.kg) : null} />} />
          </div>

          <Panel title="From gross billed to profit" sub="Every rupee billed, step by step. Grey rows are totals you can read the margin from.">
            {[
              { label: 'Gross billed', v: a.gross, color: C.rev, total: true },
              { label: 'Deductions', v: a.ded, color: C.bad, sign: '−' },
              { label: 'Net revenue', v: a.net, color: C.rev, total: true },
              { label: 'First mile', v: a.prs, color: C.l1, sign: '−' },
              { label: 'Mid mile', v: a.man, color: C.l1, sign: '−' },
              { label: 'Last mile', v: a.drs, color: C.l1, sign: '−' },
              { label: 'Level 1 margin', v: a.m1, color: a.m1 >= 0 ? C.ok : C.bad, total: true },
              { label: 'Sortation', v: a.sort, color: C.l2, sign: '−' },
              { label: 'Storage', v: a.stor, color: C.l2, sign: '−' },
              { label: 'Level 2 margin', v: a.m2, color: a.m2 >= 0 ? C.ok : C.bad, total: true },
              { label: 'Overheads (Level 3)', v: a.l3, color: C.l3, sign: '−' },
              { label: 'Profit', v: a.m3, color: a.m3 >= 0 ? C.ok : C.bad, total: true },
            ].map((s) => (
              <TreeRow key={s.label} strong={s.total} depth={s.total ? 0 : 1} sign={s.sign} label={s.label} value={fmtMoney(s.v)} share={s.v} max={a.gross} color={s.color} right={`${pc(safe(s.v, a.net))} of net`} />
            ))}
          </Panel>

          {insights.length > 0 && (
            <Panel title="What stands out" sub="Worked out from the numbers above for this period and these filters.">
              <div className="grid gap-3 md:grid-cols-2">
                {insights.map((x, i) => (
                  <div key={i} className={`rounded-xl border px-4 py-3 ${x.tone === 'bad' ? 'border-rose-200 bg-rose-50/60' : x.tone === 'warn' ? 'border-amber-200 bg-amber-50/60' : 'border-emerald-200 bg-emerald-50/60'}`}>
                    <div className="text-sm font-semibold text-slate-900">{x.t}</div>
                    <div className="mt-0.5 text-xs text-slate-600">{x.d}</div>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          <Panel title="Profit by client" sub="Net revenue less the cost of serving them. Click a header to sort; click a client to focus on it.">
            <div className="-mx-5 overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse">
                <thead><tr>
                  <SortTh k="name" sort={sort} setSort={setSort}>Client</SortTh>
                  <SortTh k="net" sort={sort} setSort={setSort}>Net revenue</SortTh>
                  <SortTh k="cost" sort={sort} setSort={setSort}>Cost</SortTh>
                  <SortTh k="m3" sort={sort} setSort={setSort}>Profit</SortTh>
                  <SortTh k="margin" sort={sort} setSort={setSort}>Margin</SortTh>
                  <th className={th}>Per kg: earned / cost</th>
                </tr></thead>
                <tbody>
                  {clientRows.map((r) => (
                    <tr key={r.name} onClick={() => setClient(client.length === 1 && client[0] === r.name ? [] : [r.name])} className="cursor-pointer border-t border-slate-100 hover:bg-slate-50/70">
                      <td className={`${td} font-medium text-slate-900`}>{r.name}</td>
                      <td className={td}>{fmtMoney(r.net)}</td>
                      <td className={td}>{fmtMoney(r.cost)}</td>
                      <td className={`${td} font-medium ${r.m3 >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>{fmtMoney(r.m3)}</td>
                      <td className={td}>
                        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${r.margin >= 0.1 ? 'bg-emerald-50 text-emerald-700' : r.margin >= 0.03 ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}>{pc(r.margin)}</span>
                      </td>
                      <td className={td}>{inr2(r.perKg)} / {inr2(r.costKg)}</td>
                    </tr>
                  ))}
                  {clientRows.length === 0 && <tr><td colSpan={6} className="px-6 py-8 text-center text-sm text-slate-400">No client matches.</td></tr>}
                </tbody>
              </table>
            </div>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Lanes, weakest first" sub="Profit margin. Red lanes lose money after all three levels.">
              <BarList fmt={(v) => pc(v)} rows={laneRows.slice(0, 6).map((g) => ({ k: g.name, v: Math.abs(g.margin), color: g.margin < 0 ? C.bad : g.margin < 0.05 ? '#f59e0b' : C.ok, note: `${g.margin < 0 ? '−' : ''}${fmtMoney(Math.abs(g.m3))}` }))} />
            </Panel>
            <Panel title="Profit by transport mode" sub="Margin on net revenue">
              <BarList fmt={(v) => pc(v)} rows={byMode.sort((x, y) => y.margin - x.margin).map((g) => ({ k: g.name, v: Math.abs(g.margin), color: g.margin < 0 ? C.bad : C.ok, note: `${g.margin < 0 ? '−' : ''}${fmtMoney(Math.abs(g.m3))}` }))} />
            </Panel>
          </div>

          <Panel title="Six-month trend" sub="Bars are cost by level, the line is profit margin. The period filter does not apply here.">
            <MonthBars months={MONTHS} fmt={fmtMoney}
              series={[{ label: 'Level 1 · movement', values: monthly.map((m) => m.l1), color: C.l1 }, { label: 'Level 2 · hubs', values: monthly.map((m) => m.l2), color: C.l2 }, { label: 'Level 3 · overheads', values: monthly.map((m) => m.l3), color: C.l3 }]}
              line={{ label: 'Profit margin %', values: monthly.map((m) => Math.max(0, safe(m.m3, m.net))), max: Math.max(...monthly.map((m) => safe(m.m3, m.net)), 0.01) * 1.2 }} />
          </Panel>
        </>
      )}
    </div>
  )
}
