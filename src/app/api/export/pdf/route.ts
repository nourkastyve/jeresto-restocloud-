import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guards";
import { formatFcfa } from "@/lib/utils";

function rangeFor(period: string) {
  const now = new Date();
  const start = new Date(now);
  if (period === "day") start.setHours(0,0,0,0);
  else if (period === "week") { const d = (now.getDay()+6)%7; start.setDate(now.getDate()-d); start.setHours(0,0,0,0); }
  else if (period === "month") { start.setDate(1); start.setHours(0,0,0,0); }
  else { start.setMonth(0,1); start.setHours(0,0,0,0); }
  return { start, end: now };
}

export async function GET(req: NextRequest) {
  const user = await requireRole(["MANAGER","GERANT"]);
  const period = req.nextUrl.searchParams.get("period") || "month";
  const { start } = rangeFor(period);
  const rid = user.restaurantId!;
  const [restaurant, orders, expenses] = await Promise.all([
    prisma.restaurant.findUnique({ where: { id: rid } }),
    prisma.order.findMany({ where: { restaurantId: rid, createdAt: { gte: start } }, include: { items: true, table: true }, orderBy: { createdAt: "desc" } }),
    prisma.expense.findMany({ where: { restaurantId: rid, incurredAt: { gte: start } } }),
  ]);
  const served = orders.filter(o => o.status === "SERVED");
  const revenue = served.reduce((s,o)=>s+o.total,0);
  const expenseTotal = expenses.reduce((s,e)=>s+e.amount,0);
  const net = revenue - expenseTotal;
  const byTable = new Map<string,{name:string,total:number,count:number}>();
  for (const o of served) { const c = byTable.get(o.tableId) || {name:o.table.name,total:0,count:0}; c.total+=o.total; c.count++; byTable.set(o.tableId,c); }
  const topTables = [...byTable.values()].sort((a,b)=>b.total-a.total).slice(0,10);
  const byDish = new Map<string,{name:string,qty:number,total:number}>();
  for (const o of served) for (const i of o.items) { const c = byDish.get(i.titleSnapshot)||{name:i.titleSnapshot,qty:0,total:0}; c.qty+=i.quantity; c.total+=i.quantity*i.priceSnapshot; byDish.set(i.titleSnapshot,c); }
  const topDishes = [...byDish.values()].sort((a,b)=>b.total-a.total).slice(0,10);

  const rows = (arr: string[][]) => arr.map(r=>`<tr>${r.map(c=>`<td style="padding:8px;border-bottom:1px solid #eee">${c}</td>`).join("")}</tr>`).join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>Rapport</title>
  <style>body{font-family:-apple-system,BlinkMacSystemFont,Helvetica,Arial,sans-serif;color:#1d1d1f;padding:32px;max-width:1000px;margin:0 auto}
  h1{margin:0 0 4px;font-size:28px} .muted{color:#6e6e73} .cards{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:20px 0}
  .card{border:1px solid #e5e5e5;border-radius:14px;padding:16px}.k{font-size:12px;color:#6e6e73;font-weight:600}.v{font-size:24px;font-weight:700;margin-top:6px}
  table{width:100%;border-collapse:collapse;font-size:13px} th{text-align:left;font-size:11px;color:#6e6e73;padding:8px;border-bottom:1px solid #ddd}
  @media print{.noprint{display:none}}</style></head><body>
  <div class="noprint" style="margin-bottom:16px"><button onclick="window.print()" style="padding:10px 16px;border-radius:999px;border:0;background:#1d1d1f;color:#fff;font-weight:600;cursor:pointer">Imprimer / PDF</button></div>
  <h1>${restaurant?.name || "Restaurant"} — Rapport</h1>
  <div class="muted">Période: ${period} · Généré le ${new Date().toLocaleString("fr-FR")}</div>
  <div class="cards">
    <div class="card"><div class="k">CA (commandes servies)</div><div class="v">${formatFcfa(revenue)}</div><div class="muted">${served.length} servies / ${orders.length} total</div></div>
    <div class="card"><div class="k">Dépenses</div><div class="v">${formatFcfa(expenseTotal)}</div></div>
    <div class="card"><div class="k">Bénéfice net</div><div class="v" style="color:${net>=0?"#177a4d":"#c83c3c"}">${formatFcfa(net)}</div></div>
  </div>
  <h2>Top tables</h2>
  <table><thead><tr><th>Table</th><th>Commandes</th><th>CA</th></tr></thead><tbody>${rows(topTables.map(t=>[t.name,String(t.count),formatFcfa(t.total)])) || '<tr><td colspan="3" style="padding:8px;color:#888">Aucune donnée</td></tr>'}</tbody></table>
  <h2 style="margin-top:24px">Top plats</h2>
  <table><thead><tr><th>Plat</th><th>Qté</th><th>CA</th></tr></thead><tbody>${rows(topDishes.map(d=>[d.name,String(d.qty),formatFcfa(d.total)])) || '<tr><td colspan="3" style="padding:8px;color:#888">Aucune donnée</td></tr>'}</tbody></table>
  </body></html>`;

  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
