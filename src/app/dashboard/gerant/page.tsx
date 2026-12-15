import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guards";
import { DashboardShell } from "@/components/dashboard/Shell";
import { formatFcfa } from "@/lib/utils";
import { createStaffAction } from "./actions";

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

export default async function GerantPage({ searchParams }: { searchParams: Promise<{ period?: string; ok?: string; error?: string }> }) {
  const user = await requireRole(["GERANT"]);
  const sp = await searchParams;
  const period = ["day","week","month","year"].includes(sp.period||"") ? sp.period! : "month";
  const { start } = rangeFor(period);
  const rid = user.restaurantId!;
  const [staff, orders, expenses, restaurant] = await Promise.all([
    prisma.user.findMany({ where: { restaurantId: rid }, orderBy: { createdAt: "desc" } }),
    prisma.order.findMany({ where: { restaurantId: rid, createdAt: { gte: start }, status: { not: "REFUSED" } }, include: { items: true, table: true } }),
    prisma.expense.findMany({ where: { restaurantId: rid, incurredAt: { gte: start } } }),
    prisma.restaurant.findUnique({ where: { id: rid } }),
  ]);
  const served = orders.filter(o => o.status === "SERVED");
  const revenue = served.reduce((s,o)=>s+o.total,0);
  const expenseTotal = expenses.reduce((s,e)=>s+e.amount,0);
  const net = revenue - expenseTotal;
  const byTable = new Map<string,{name:string,total:number,count:number}>();
  for (const o of served) {
    const k = o.tableId; const cur = byTable.get(k) || {name:o.table.name,total:0,count:0};
    cur.total += o.total; cur.count += 1; byTable.set(k, cur);
  }
  const topTables = [...byTable.values()].sort((a,b)=>b.total-a.total).slice(0,5);

  return (
    <DashboardShell
      title={restaurant?.name || "Espace gérant"}
      subtitle="Performance du restaurant et gestion de l’équipe."
      links={[
        { href: "/dashboard/gerant", label: "Vue d’ensemble" },
        { href: "/dashboard/manager/menu", label: "Menu" },
        { href: "/dashboard/manager/tables", label: "Tables & QR" },
        { href: "/dashboard/manager/stats", label: "Stats & exports" },
        { href: "/dashboard/manager/generate", label: "Génération" },
      ]}
    >
      {sp.error && <div className="notice bad" style={{marginBottom:14}}>{sp.error}</div>}
      {sp.ok && <div className="notice good" style={{marginBottom:14}}>{sp.ok}</div>}

      <div className="toolbar" style={{marginBottom:18}}>
        <span className="muted" style={{fontSize:13}}>Période :</span>
        {([ ["day","Jour"],["week","Semaine"],["month","Mois"],["year","Année"] ] as const).map(([k,l]) => (
          <a key={k} href={`/dashboard/gerant?period=${k}`} className={`btn btn-sm ${period===k?"btn-primary":"btn-ghost"}`}>{l}</a>
        ))}
      </div>

      <div className="grid grid-3" style={{marginBottom:20}}>
        <div className="card stat"><div className="k">Chiffre d’affaires (servi)</div><div className="v">{formatFcfa(revenue)}</div><div className="s">{served.length} commandes servies</div></div>
        <div className="card stat"><div className="k">Dépenses</div><div className="v">{formatFcfa(expenseTotal)}</div><div className="s">Approvisionnements saisis</div></div>
        <div className="card stat"><div className="k">Bénéfice net</div><div className="v" style={{color: net>=0?"#177a4d":"#c83c3c"}}>{formatFcfa(net)}</div><div className="s">CA - dépenses</div></div>
      </div>

      <div className="grid grid-2" style={{alignItems:"start"}}>
        <div className="card" style={{padding:22}}>
          <h2 style={{margin:"0 0 14px", fontSize:20}}>Créer un membre d’équipe</h2>
          <form action={createStaffAction}>
            <div className="field"><label className="label">Nom</label><input className="input" name="name" required /></div>
            <div className="form-row">
              <div className="field"><label className="label">Email</label><input className="input" name="email" type="email" required /></div>
              <div className="field"><label className="label">Mot de passe</label><input className="input" name="password" type="password" minLength={6} required /></div>
            </div>
            <div className="field">
              <label className="label">Rôle</label>
              <select className="input" name="role" required defaultValue="SERVEUR">
                <option value="MANAGER">Manager</option>
                <option value="SERVEUR">Serveur / Serveuse</option>
                <option value="CUISINIER">Cuisinier</option>
              </select>
            </div>
            <button className="btn btn-primary" type="submit">Créer le compte</button>
          </form>
        </div>

        <div className="card" style={{padding:22}}>
          <h2 style={{margin:"0 0 14px", fontSize:20}}>Équipe</h2>
          <div className="stack">
            {staff.map(s => (
              <div key={s.id} style={{display:"flex", justifyContent:"space-between", gap:10, padding:"10px 0", borderBottom:"1px solid var(--line)"}}>
                <div>
                  <div style={{fontWeight:600}}>{s.name}</div>
                  <div className="muted" style={{fontSize:13}}>{s.email}</div>
                </div>
                <span className="pill">{s.role}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card" style={{padding:22, marginTop:20}}>
        <h2 style={{margin:"0 0 14px", fontSize:20}}>Tables les plus performantes</h2>
        {topTables.length === 0 ? <div className="muted">Aucune donnée sur la période.</div> : (
          <div className="table-wrap"><table><thead><tr><th>Table</th><th>Commandes servies</th><th>CA</th></tr></thead>
          <tbody>{topTables.map(t => <tr key={t.name}><td style={{fontWeight:600}}>{t.name}</td><td>{t.count}</td><td>{formatFcfa(t.total)}</td></tr>)}</tbody></table></div>
        )}
      </div>
    </DashboardShell>
  );
}
