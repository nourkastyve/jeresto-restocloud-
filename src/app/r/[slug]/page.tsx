import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Nav } from "@/components/Nav";
import { formatFcfa } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function RestaurantMenuPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const restaurant = await prisma.restaurant.findUnique({
    where: { slug },
    include: {
      categories: { orderBy: { createdAt: "asc" } },
      dishes: { where: { available: true }, orderBy: { createdAt: "desc" }, include: { category: true } },
    },
  });
  if (!restaurant) return notFound();

  const uncategorized = restaurant.dishes.filter((d) => !d.categoryId);
  const byCat = restaurant.categories.map((c) => ({ ...c, dishes: restaurant.dishes.filter((d) => d.categoryId === c.id) })).filter((c) => c.dishes.length > 0);

  return (
    <>
      <Nav />
      <main>
        <section className="page-hero" style={{ paddingBottom: 24 }}>
          <div className="container">
            <p className="pill" style={{ marginBottom: 14 }}>Menu digital</p>
            <h1 style={{ fontSize: "clamp(34px,5vw,56px)" }}>{restaurant.name}</h1>
            <p>{restaurant.description || restaurant.address || "Découvrez notre carte."}</p>
            <div style={{ marginTop: 14 }} className="muted">Visiteur : consultation du menu uniquement. Scannez le QR code de votre table pour commander.</div>
          </div>
        </section>

        <section className="section" style={{ paddingTop: 8 }}>
          <div className="container">
            {restaurant.dishes.length === 0 ? (
              <div className="card empty">Le menu sera bientôt disponible.</div>
            ) : (
              <div className="stack" style={{ gap: 32 }}>
                {[...byCat, ...(uncategorized.length ? [{ id: "_", name: "Autres", dishes: uncategorized }] : [])].map((group) => (
                  <div key={group.id}>
                    <h2 style={{ fontSize: 24, margin: "0 0 14px", letterSpacing: "-0.02em" }}>{group.name}</h2>
                    <div className="grid grid-2">
                      {group.dishes.map((dish) => (
                        <article key={dish.id} className="card menu-item">
                          <div className="menu-img">
                            {dish.imageUrl ? <img src={dish.imageUrl} alt={dish.title} /> : <span>🍽️</span>}
                          </div>
                          <div className="menu-body">
                            <h3>{dish.title}</h3>
                            <p>{dish.description || " "}</p>
                            <div className="menu-foot">
                              <span className="price">{formatFcfa(dish.price)}</span>
                              <span className="pill good">Disponible</span>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
