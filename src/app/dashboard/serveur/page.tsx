import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guards";
import { DashboardShell } from "@/components/dashboard/Shell";
import { formatFcfa } from "@/lib/utils";
import { STATUS_LABELS, STATUS_TONE } from "@/lib/constants";
import { updateOrderStatusAction } from "@/app/dashboard/manager/orders/actions";
import { AutoRefresh } from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

export default async function ServeurPage() {
  const user = await requireRole(["SERVEUR","MANAGER","GERANT"]);
  const rid = user.restaurantId!;
  const orders = await prisma.order.findMany({
    where: { restaurantId: rid, status: { in: ["PENDING","ACCEPTED","PREPARING","READY"] } },
    include: { table: true, items: { orderBy: [{priority:"desc"},{createdAt:"asc"}] } },
    orderBy: [{ status: "asc" }, { createdAt: "asc" }],
  });
  return (
    <DashboardShell title="Service" subtitle="Validez, refusez et marquez les commandes servies. Rafraîchissement auto." links={[{href:"/dashboard/serveur", label:"Commandes"},{href:"/dashboard/manager/menu", label:"Menu"}]}>
      <AutoRefresh ms={5000} />
      <div className="grid grid-2">
        {orders.length === 0 && <div className="card empty">Aucune commande en cours.</div>}
        {orders.map(o => (
          <div key={o.id} className="card order-card">
            <div className="order-head">
              <div>
                <div className="order-id">#{o.id.slice(-5).toUpperCase()} · {o.table.name}</div>
                <div className="muted" style={{fontSize:13}}>{o.customerName} · {new Date(o.createdAt).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}</div>
              </div>
              <span className={`pill ${STATUS_TONE[o.status]||""}`}>{STATUS_LABELS[o.status]||o.status}</span>
            </div>
            <div className="order-items">
              {o.items.map(i => <div key={i.id} className="order-item"><span>{i.quantity}× {i.titleSnapshot}</span><span className="muted">{formatFcfa(i.priceSnapshot*i.quantity)}</span></div>)}
            </div>
            {o.note && <div className="notice" style={{marginTop:10}}>Note: {o.note}</div>}
            <div className="order-total"><span>Total</span><span>{formatFcfa(o.total)}</span></div>
            <div className="order-actions">
              {o.status === "PENDING" && <>
                <form action={updateOrderStatusAction.bind(null, o.id, "ACCEPTED")}><button className="btn btn-primary btn-sm" type="submit">Accepter</button></form>
                <form action={updateOrderStatusAction.bind(null, o.id, "REFUSED")}><button className="btn btn-danger btn-sm" type="submit">Refuser</button></form>
              </>}
              {o.status === "READY" && <form action={updateOrderStatusAction.bind(null, o.id, "SERVED")}><button className="btn btn-primary btn-sm" type="submit">Marquer servie</button></form>}
              {["ACCEPTED","PREPARING"].includes(o.status) && <span className="muted" style={{fontSize:13}}>En cuisine…</span>}
            </div>
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
