import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guards";
import { DashboardShell } from "@/components/dashboard/Shell";
import { formatFcfa } from "@/lib/utils";
import { addExpenseAction } from "./actions";

export const dynamic = "force-dynamic";

function rangeFor(period: string) {
  const now = new Date();
  const start = new Date(now);
  if (period === "day") start.setHours(0,0,0,0);
  else if (period === "week") { const d = (now.getDay()+6)%7; start.setDate(now.getDate()-d); start.setHours(0,0,0,0); }
  else if (period === "month") { start.setDate(1); start.setHours(0,0,0,0); }
  else { start.setMonth(0,1); start.setHours(0,0,0,0); }
  return { start, end: now };
}

export default async function StatsPage({ searchParams }: { searchParams: Promise<{ period?: string; ok?: string; error?: string }> }) {
  const user = await requireRole(["MANAGER","GERANT"]);
  const sp = await searchParams;
  const period = ["day","week","month","year"].includes(sp.period||"") ? sp.period! : "week";
  const { start } = rangeFor(period);
  const rid = user.restaurantId!;
  const [orders, expenses] = await Promise.all([
    prisma.order.findMany({ where: { restaurantId: rid, createdAt: { gte: start } }, include: { items: true, table: true }, orderBy: { createdAt: "desc" } }),
    prisma.expense.findMany({ where: { restaurantId: rid, incurredAt: { gte: start } }, orderBy: { incurredAt: "desc" } }),
  ]);
  const served = orders.filter(o => o.status === "SERVED");
  const revenue = served.reduce((s,o)=>s+o.total,0);
  const expenseTotal = expenses.reduce((s,e)=>s+e.amount,0);
  const net = revenue - expenseTotal;
  const byTable = new Map<string,{name:string,total:number,count:number}>();
  for (const o of served) { const c = byTable.get(o.tableId) || {name:o.table.name,total:0,count:0}; c.total+=o.total; c.count++; byTable.set(o.tableId,c); }
  const topTables = [...byTable.values()].sort((a,b)=>b.total-a.total);
  const byDish = new Map<string,{name:string,qty:number,total:number}>();
  for (const o of served) for (const i of o.items) { const c = byDish.get(i.titleSnapshot) || {name:i.titleSnapshot,qty:0,total:0}; c.qty+=i.quantity; c.total+=i.quantity*i.priceSnapshot; byDish.set(i.titleSnapshot,c); }
  const topDishes = [...byDish.values()].sort((a,b)=>b.total-a.total).slice(0,10);

  const links = [
    { href: user.role === "GERANT" ? "/dashboard/gerant" : "/dashboard/manager/orders", label: "Vue d’ensemble" },
    { href: "/dashboard/manager/menu", label: "Menu" },
    { href: "/dashboard/manager/tables", label: "Tables & QR" },
    { href: "/dashboard/manager/orders", label: "Commandes" },
    { href: "/dashboard/manager/stats", label: "Stats & exports" },
    { href: "/dashboard/manager/generate", label: "Génération" },
  ];

  return (
    <DashboardShell title="Statistiques & exports" subtitle="Ventes, top tables/plats, dépenses et bénéfice net." links={links}>
      {sp.error && <div className="notice bad" style={{marginBottom:14}}>{sp.error}</div>}
      {sp.ok && <div className="notice good" style={{marginBottom:14}}>{sp.ok}</div>}
      <div className="toolbar" style={{marginBottom:18}}>
        <span className="muted" style={{fontSize:13}}>Période :</span>
        {([ ["day","Jour"],["week","Semaine"],["month","Mois"],["year","Année"] ] as const).map(([k,l]) => (
          <a key={k} href={`/dashboard/manager/stats?period=${k}`} className={`btn btn-sm ${period===k?"btn-primary":"btn-ghost"}`}>{l}</a>
        ))}
        <span style={{flex:1}} />
        <a className="btn btn-ghost btn-sm" href={`/api/export/excel?period=${period}`}>Exporter Excel</a>
        <a className="btn btn-ghost btn-sm" href={`/api/export/pdf?period=${period}`} target="_blank">Rapport PDF</a>
      </div>

      <div className="grid grid-3" style={{marginBottom:20}}>
        <div className="card stat"><div className="k">CA (servi)</div><div className="v">{formatFcfa(revenue)}</div><div className="s">{served.length} commandes servies / {orders.length} total</div></div>
        <div className="card stat"><div className="k">Dépenses</div><div className="v">{formatFcfa(expenseTotal)}</div><div className="s">Approvisionnements</div></div>
        <div className="card stat"><div className="k">Bénéfice net</div><div className="v" style={{color: net>=0?"#177a4d":"#c83c3c"}}>{formatFcfa(net)}</div><div className="s">CA - dépenses</div></div>
      </div>

      <div className="grid grid-2" style={{alignItems:"start"}}>
        <div className="card" style={{padding:22}}>
          <h2 style={{margin:"0 0 14px", fontSize:20}}>Top tables</h2>
          <div className="table-wrap"><table><thead><tr><th>Table</th><th>Cmd</th><th>CA</th></tr></thead>
            <tbody>{topTables.length===0 ? <tr><td colSpan={3} className="muted">Aucune donnée.</td></tr> : topTables.map(t=><tr key={t.name}><td style={{fontWeight:600}}>{t.name}</td><td>{t.count}</td><td>{formatFcfa(t.total)}</td></tr>)}</tbody>
          </table></div>
        </div>
        <div className="card" style={{padding:22}}>
          <h2 style={{margin:"0 0 14px", fontSize:20}}>Top plats</h2>
          <div className="table-wrap"><table><thead><tr><th>Plat</th><th>Qté</th><th>CA</th></tr></thead>
            <tbody>{topDishes.length===0 ? <tr><td colSpan={3} className="muted">Aucune donnée.</td></tr> : topDishes.map(d=><tr key={d.name}><td style={{fontWeight:600}}>{d.name}</td><td>{d.qty}</td><td>{formatFcfa(d.total)}</td></tr>)}</tbody>
          </table></div>
        </div>
      </div>

      <div className="grid grid-2" style={{alignItems:"start", marginTop:20}}>
        <div className="card" style={{padding:22}}>
          <h2 style={{margin:"0 0 14px", fontSize:20}}>Ajouter une dépense</h2>
          <form action={addExpenseAction}>
            <div className="field"><label className="label">Libellé</label><input className="input" name="label" required placeholder="Approvisionnement marché..." /></div>
            <div className="form-row">
              <div className="field"><label className="label">Montant (FCFA)</label><input className="input" name="amount" type="number" min={0} required /></div>
              <div className="field"><label className="label">Date</label><input className="input" name="date" type="date" /></div>
            </div>
            <button className="btn btn-primary" type="submit">Enregistrer</button>
          </form>
        </div>
        <div className="card" style={{padding:22}}>
          <h2 style={{margin:"0 0 14px", fontSize:20}}>Dépenses récentes</h2>
          <div className="stack">
            {expenses.length===0 && <div className="muted">Aucune dépense.</div>}
            {expenses.slice(0,10).map(e => (
              <div key={e.id} style={{display:"flex", justifyContent:"space-between", gap:10, padding:"10px 0", borderBottom:"1px solid var(--line)"}}>
                <div><div style={{fontWeight:600}}>{e.label}</div><div className="muted" style={{fontSize:12}}>{new Date(e.incurredAt).toLocaleDateString("fr-FR")}</div></div>
                <div style={{fontWeight:700}}>{formatFcfa(e.amount)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
