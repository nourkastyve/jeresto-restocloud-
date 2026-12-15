import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guards";

function rangeFor(period: string) {
  const now = new Date();
  const start = new Date(now);
  if (period === "day") start.setHours(0,0,0,0);
  else if (period === "week") { const d = (now.getDay()+6)%7; start.setDate(now.getDate()-d); start.setHours(0,0,0,0); }
  else if (period === "month") { start.setDate(1); start.setHours(0,0,0,0); }
  else { start.setMonth(0,1); start.setHours(0,0,0,0); }
  return { start, end: now };
}

function esc(v: unknown) {
  const s = String(v ?? "");
  if (/[",\n;]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

export async function GET(req: NextRequest) {
  const user = await requireRole(["MANAGER","GERANT"]);
  const period = req.nextUrl.searchParams.get("period") || "month";
  const { start } = rangeFor(period);
  const rid = user.restaurantId!;
  const orders = await prisma.order.findMany({ where: { restaurantId: rid, createdAt: { gte: start } }, include: { items: true, table: true }, orderBy: { createdAt: "desc" } });

  const header = ["Date","Commande","Table","Client","Statut","Total_FCFA","Articles"].join(";");
  const rows = orders.map(o => [
    new Date(o.createdAt).toLocaleString("fr-FR"),
    o.id.slice(-8).toUpperCase(),
    o.table.name,
    o.customerName,
    o.status,
    o.total,
    o.items.map(i => `${i.quantity}x ${i.titleSnapshot}`).join(" | "),
  ].map(esc).join(";"));
  const csv = "\uFEFF" + [header, ...rows].join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ventes-${period}.csv"`,
    },
  });
}
