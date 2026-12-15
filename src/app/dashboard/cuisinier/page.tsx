import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guards";
import { DashboardShell } from "@/components/dashboard/Shell";
import { formatFcfa } from "@/lib/utils";
import { STATUS_LABELS, STATUS_TONE } from "@/lib/constants";
import { updateOrderStatusAction } from "@/app/dashboard/manager/orders/actions";
import { AutoRefresh } from "@/components/AutoRefresh";

export const dynamic = "force-dynamic";

export default async function CuisinierPage() {
  const user = await requireRole(["CUISINIER","MANAGER","GERANT"]);
  const rid = user.restaurantId!;
  const orders = await prisma.order.findMany({
    where: { restaurantId: rid, status: { in: ["ACCEPTED","PREPARING"] } },
    include: { table: true, items: { orderBy: [{ priority: "desc" }, { createdAt: "asc" }] } },
    orderBy: [{ createdAt: "asc" }],
  });
  return (
    <DashboardShell title="Cuisine" subtitle="Commandes à traiter par ordre d’arrivée. Les plats prioritaires apparaissent en premier." links={[{href:"/dashboard/cuisinier", label:"Cuisine"}]}>
      <AutoRefresh ms={5000} />
      <div className="stack">
        {orders.length === 0 && <div className="card empty">Aucune commande en cuisine.</div>}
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
              {o.items.map(i => (
                <div key={i.id} className="order-item" style={{alignItems:"center"}}>
                  <span style={{fontWeight:600, fontSize:16}}>{i.quantity}× {i.titleSnapshot} {i.priority>0 && <span className="pill accent" style={{marginLeft:8}}>PRIORITAIRE</span>}</span>
                  <span className="muted">{formatFcfa(i.priceSnapshot*i.quantity)}</span>
                </div>
              ))}
            </div>
            {o.note && <div className="notice warn" style={{marginTop:10}}>Note: {o.note}</div>}
            <div className="order-actions">
              {o.status === "ACCEPTED" && <form action={updateOrderStatusAction.bind(null, o.id, "PREPARING")}><button className="btn btn-accent" type="submit">Commencer la préparation</button></form>}
              {o.status === "PREPARING" && <form action={updateOrderStatusAction.bind(null, o.id, "READY")}><button className="btn btn-primary" type="submit">Marquer prête</button></form>}
            </div>
          </div>
        ))}
      </div>
    </DashboardShell>
  );
}
