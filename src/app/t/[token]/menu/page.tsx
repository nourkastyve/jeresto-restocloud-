import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Nav } from "@/components/Nav";
import { getTableSession } from "@/lib/session";
import { formatFcfa } from "@/lib/utils";
import { placeOrderAction } from "./actions";
import { STATUS_LABELS, STATUS_TONE } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function TableMenuPage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ ok?: string; error?: string }> }) {
  const { token } = await params;
  const sp = await searchParams;
  const table = await prisma.table.findUnique({ where: { qrToken: token }, include: { restaurant: true } });
  if (!table) return notFound();
  const session = await getTableSession();
  if (!session || session.tableId !== table.id) redirect(`/t/${token}`);

  const restaurant = await prisma.restaurant.findUnique({
    where: { id: table.restaurantId },
    include: {
      categories: { orderBy: { createdAt: "asc" } },
      dishes: { where: { available: true }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!restaurant) return notFound();

  const myOrders = await prisma.order.findMany({
    where: { sessionId: session.id },
    include: { items: true },
    orderBy: { createdAt: "desc" },
    take: 10,
  });

  const groups = [
    ...restaurant.categories.map((c) => ({ id: c.id, name: c.name, dishes: restaurant.dishes.filter((d) => d.categoryId === c.id) })).filter(g => g.dishes.length),
    ...(restaurant.dishes.some(d => !d.categoryId) ? [{ id: "_", name: "Autres", dishes: restaurant.dishes.filter(d => !d.categoryId) }] : []),
  ];

  return (
    <>
      <Nav />
      <main className="section" style={{ paddingTop: 28 }}>
        <div className="container">
          <div className="section-head">
            <div>
              <p className="pill accent" style={{ marginBottom: 10 }}>{table.name} · {session.customerName}</p>
              <h2 style={{ fontSize: 34 }}>{restaurant.name}</h2>
              <p>Choisissez vos plats puis validez la commande. Vous pouvez modifier dans les 5 min tant qu’elle n’est pas validée.</p>
            </div>
          </div>

          {sp.ok && <div className="notice good" style={{ marginBottom: 16 }}>{sp.ok}</div>}
          {sp.error && <div className="notice bad" style={{ marginBottom: 16 }}>{sp.error}</div>}

          <div className="order-layout">
            <div className="stack" style={{ gap: 28 }}>
              {groups.map((group) => (
                <div key={group.id}>
                  <h3 style={{ margin: "0 0 12px", fontSize: 22, letterSpacing: "-0.01em" }}>{group.name}</h3>
                  <div className="stack">
                    {group.dishes.map((dish) => (
                      <article key={dish.id} className="card menu-item">
                        <div className="menu-img">{dish.imageUrl ? <img src={dish.imageUrl} alt={dish.title} /> : <span>🍽️</span>}</div>
                        <div className="menu-body">
                          <h3>{dish.title}</h3>
                          <p>{dish.description || ""}</p>
                          <div className="menu-foot">
                            <span className="price">{formatFcfa(dish.price)}</span>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <label className="muted" style={{ fontSize: 13 }}>Qté</label>
                              <input className="input" style={{ width: 76, padding: "8px 10px" }} type="number" min={0} defaultValue={0} name={`qty_${dish.id}`} form="order-form" />
                            </div>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </div>
              ))}
              {groups.length === 0 && <div className="card empty">Aucun plat disponible pour le moment.</div>}
            </div>

            <div className="order-summary stack">
              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ margin: "0 0 6px", fontSize: 20 }}>Votre commande</h3>
                <p className="muted" style={{ margin: "0 0 14px", fontSize: 14 }}>Sélectionnez les quantités puis envoyez.</p>
                <form id="order-form" action={placeOrderAction}>
                  <input type="hidden" name="tableToken" value={token} />
                  <div className="field">
                    <label className="label" htmlFor="note">Note (optionnel)</label>
                    <textarea className="input" id="note" name="note" rows={3} placeholder="Sans piment, etc." />
                  </div>
                  <button className="btn btn-primary" style={{ width: "100%" }} type="submit">Commander</button>
                </form>
              </div>

              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ margin: "0 0 12px", fontSize: 20 }}>Mes commandes</h3>
                <div className="stack">
                  {myOrders.length === 0 && <div className="muted" style={{ fontSize: 14 }}>Aucune commande pour l’instant.</div>}
                  {myOrders.map((o) => {
                    const canEdit = o.status === "PENDING" && (Date.now() - new Date(o.createdAt).getTime()) < 5 * 60 * 1000;
                    return (
                      <div key={o.id} style={{ padding: "12px 0", borderBottom: "1px solid var(--line)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, marginBottom: 8 }}>
                          <span style={{ fontWeight: 600, fontSize: 14 }}>#{o.id.slice(-5).toUpperCase()}</span>
                          <span className={`pill ${STATUS_TONE[o.status] || ""}`}>{STATUS_LABELS[o.status] || o.status}</span>
                        </div>
                        <div className="muted" style={{ fontSize: 13, lineHeight: 1.6 }}>
                          {o.items.map((i) => <div key={i.id}>{i.quantity}× {i.titleSnapshot}</div>)}
                        </div>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 8, gap: 8 }}>
                          <span style={{ fontWeight: 700, fontSize: 14 }}>{formatFcfa(o.total)}</span>
                          {canEdit && (
                            <form action={async () => { "use server"; const { cancelMyOrderAction } = await import("./actions"); await cancelMyOrderAction(o.id, token); }}>
                              <button className="btn btn-ghost btn-sm" type="submit">Annuler / modifier</button>
                            </form>
                          )}
                        </div>
                        {o.status === "REFUSED" && <div className="notice bad" style={{ marginTop: 8, fontSize: 13 }}>Commande refusée. Vous pouvez choisir une autre commande.</div>}
                        {o.status === "READY" && <div className="notice good" style={{ marginTop: 8, fontSize: 13 }}>Votre commande est prête.</div>}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
