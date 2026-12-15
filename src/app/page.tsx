import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { Nav } from "@/components/Nav";

export const dynamic = "force-dynamic";

export default async function Home() {
  const restaurants = await prisma.restaurant.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { dishes: true, tables: true } } },
  });

  return (
    <>
      <Nav />
      <main>
        <section className="page-hero">
          <div className="container">
            <h1>Découvrez les <em>meilleures tables</em><br />près de vous</h1>
            <p>Scannez. Explorez. Savourez. Des menus interactifs pour chaque restaurant, pensés pour une expérience fluide.</p>
            <div style={{ display: "flex", gap: 12, marginTop: 28, flexWrap: "wrap" }}>
              <a href="#restaurants" className="btn btn-accent">Explorer les restaurants</a>
              <Link href="/login" className="btn btn-ghost">Espace restaurateur</Link>
            </div>
          </div>
        </section>

        <section className="section" id="restaurants">
          <div className="container">
            <div className="section-head">
              <div>
                <h2>Restaurants populaires</h2>
                <p>Le menu, les plats et l’ambiance — en un scan.</p>
              </div>
            </div>

            {restaurants.length === 0 ? (
              <div className="card empty">
                <div style={{ fontSize: 40, marginBottom: 10 }}>🍽️</div>
                <div style={{ fontWeight: 600, color: "var(--ink)", marginBottom: 6 }}>Aucun restaurant pour le moment</div>
                <div>Les restaurants enregistrés sur la plateforme apparaîtront ici.</div>
              </div>
            ) : (
              <div className="grid grid-3">
                {restaurants.map((r) => (
                  <Link key={r.id} href={`/r/${r.slug}`} className="card resto-card">
                    <div className="resto-cover">
                      {r.coverUrl ? <img src={r.coverUrl} alt={r.name} /> : <span>🍽️</span>}
                    </div>
                    <div className="resto-body">
                      <h3>{r.name}</h3>
                      <div className="resto-meta">
                        <span>{r.address || "Adresse non renseignée"}</span>
                      </div>
                      <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
                        <span className="pill">{r._count.dishes} plats</span>
                        <span className="pill">{r._count.tables} tables</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <footer style={{ padding: "28px 0 40px", borderTop: "1px solid var(--line)" }}>
        <div className="container" style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", color: "var(--muted)", fontSize: 14 }}>
          <div><span style={{ fontWeight: 700, color: "var(--ink)" }}>JeResto</span> · La plateforme de menus digitaux nouvelle génération</div>
          <div>© 2026 JeResto — Tous droits réservés</div>
        </div>
      </footer>
    </>
  );
}
