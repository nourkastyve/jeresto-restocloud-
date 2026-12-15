import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guards";
import { DashboardShell } from "@/components/dashboard/Shell";
import { formatFcfa } from "@/lib/utils";
import { STATUS_LABELS, STATUS_TONE } from "@/lib/constants";
import { updateOrderStatusAction } from "./actions";
import { AutoRefresh } from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

export default async function ManagerOrdersPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const user = await requireRole(["MANAGER", "GERANT"]);
  const sp = await searchParams;
  const rid = user.restaurantId!;
  const orders = await prisma.order.findMany({
    where: { restaurantId: rid },
    include: { table: true, items: { orderBy: [{ priority: "desc" }, { createdAt: "asc" }] } },
    orderBy: [{ createdAt: "desc" }],
    take: 60,
  });
  const links = [
    { href: user.role === "GERANT" ? "/dashboard/gerant" : "/dashboard/manager/orders", label: "Vue d’ensemble" },
    { href: "/dashboard/manager/menu", label: "Menu" },
    { href: "/dashboard/manager/tables", label: "Tables & QR" },
    { href: "/dashboard/manager/orders", label: "Commandes" },
    { href: "/dashboard/manager/stats", label: "Stats & exports" },
    { href: "/dashboard/manager/generate", label: "Génération" },
  ];
  return (
    <DashboardShell title="Commandes" subtitle="Suivi en temps réel (rafraîchissement auto). Validation/servi côté service." links={links}>
      <AutoRefresh ms={5000} />
      {sp.error && <div className="notice bad" style={{marginBottom:14}}>{sp.error}</div>}
      {sp.ok && <div className="notice good" style={{marginBottom:14}}>{sp.ok}</div>}
      <div className="grid grid-2">
        {orders.length === 0 && <div className="card empty">Aucune commande.</div>}
        {orders.map(o => (
          <div key={o.id} className="card order-card">
            <div className="order-head">
              <div>
                <div className="order-id">#{o.id.slice(-5).toUpperCase()} · {o.table.name}</div>
                <div className="muted" style={{fontSize:13}}>{o.customerName} · {new Date(o.createdAt).toLocaleString("fr-FR")}</div>
              </div>
              <span className={`pill ${STATUS_TONE[o.status]||""}`}>{STATUS_LABELS[o.status]||o.status}</span>
            </div>
            <div className="order-items">
              {o.items.map(i => (
                <div key={i.id} className="order-item">
                  <span>{i.quantity}× {i.titleSnapshot} {i.priority>0 && <span className="pill accent" style={{marginLeft:6}}>Priorité</span>}</span>
                  <span className="muted">{formatFcfa(i.priceSnapshot * i.quantity)}</span>
                </div>
              ))}
            </div>
            {o.note && <div className="notice" style={{marginTop:10}}>Note: {o.note}</div>}
            <div className="order-total"><span>Total</span><span>{formatFcfa(o.total)}</span></div>
            <div className="order-actions">
              {o.status === "PENDING" && <>
                <form action={updateOrderStatusAction.bind(null, o.id, "ACCEPTED")}><button className="btn btn-primary btn-sm" type="submit">Accepter</button></form>
                <form action={updateOrderStatusAction.bind(null, o.id, "REFUSED")}><button className="btn btn-danger btn-sm" type="submit">Refuser</button></form>
              </>}
              {o.status === "ACCEPTED" && <form action={updateOrderStatusAction.bind(null, o.id, "PREPARING")}><button className="btn btn-accent btn-sm" type="submit">En préparation</button></form>}
              {o.status === "PREPARING" && <form action={updateOrderStatusAction.bind(null, o.id, "READY")}><button className="btn btn-accent btn-sm" type="submit">Prête</button></form>}
              {o.status === "READY" && <form action={updateOrderStatusAction.bind(null, o.id, "SERVED")}><button className="btn btn-primary btn-sm" type="submit">Servie</button></form>}
            </div>
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
