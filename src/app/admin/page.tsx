import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guards";
import { DashboardShell } from "@/components/dashboard/Shell";
import { createRestaurantAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  await requireRole(["SUPER_ADMIN"]);
  const sp = await searchParams;
  const restaurants = await prisma.restaurant.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { users: true, tables: true, dishes: true } } },
  });

  return (
    <DashboardShell
      title="Super Admin"
      subtitle="Créez les restaurants et les comptes gérants."
      links={[{ href: "/admin", label: "Restaurants" }]}
    >
      {sp.error && <div className="notice bad" style={{ marginBottom: 14 }}>{sp.error}</div>}
      {sp.ok && <div className="notice good" style={{ marginBottom: 14 }}>{sp.ok}</div>}

      <div className="grid grid-2" style={{ alignItems: "start" }}>
        <div className="card" style={{ padding: 22 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 20 }}>Créer un restaurant</h2>
          <form action={createRestaurantAction}>
            <div className="field">
              <label className="label">Nom du restaurant</label>
              <input className="input" name="name" required placeholder="Le Bistrot" />
            </div>
            <div className="form-row">
              <div className="field">
                <label className="label">Adresse</label>
                <input className="input" name="address" placeholder="Yaoundé..." />
              </div>
              <div className="field">
                <label className="label">Téléphone</label>
                <input className="input" name="phone" placeholder="+237..." />
              </div>
            </div>
            <div className="divider" />
            <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>Compte gérant</h3>
            <div className="field">
              <label className="label">Nom du gérant</label>
              <input className="input" name="managerName" required />
            </div>
            <div className="form-row">
              <div className="field">
                <label className="label">Email gérant</label>
                <input className="input" name="managerEmail" type="email" required />
              </div>
              <div className="field">
                <label className="label">Mot de passe</label>
                <input className="input" name="managerPassword" type="password" required minLength={6} />
              </div>
            </div>
            <button className="btn btn-primary" type="submit">Créer restaurant + gérant</button>
          </form>
        </div>

        <div className="card" style={{ padding: 22 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 20 }}>Restaurants</h2>
          <div className="stack">
            {restaurants.length === 0 && <div className="muted">Aucun restaurant.</div>}
            {restaurants.map((r) => (
              <div key={r.id} style={{ padding: "14px 0", borderBottom: "1px solid var(--line)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <div>
                    <div style={{ fontWeight: 700 }}>{r.name}</div>
                    <div className="muted" style={{ fontSize: 13 }}>{r.slug} · {r.address || "—"}</div>
                  </div>
                  <a className="btn btn-ghost btn-sm" href={`/r/${r.slug}`} target="_blank">Voir menu</a>
                </div>
                <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                  <span className="pill">{r._count.users} users</span>
                  <span className="pill">{r._count.tables} tables</span>
                  <span className="pill">{r._count.dishes} plats</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
