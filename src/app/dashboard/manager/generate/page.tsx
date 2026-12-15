import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guards";
import { DashboardShell } from "@/components/dashboard/Shell";
import { DEFAULT_DISH_IMAGES } from "@/lib/constants";
import { generateTablesAction, generateCategoriesAction, generateDishesAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function GeneratePage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const user = await requireRole(["MANAGER", "GERANT"]);
  const sp = await searchParams;
  const categories = await prisma.category.findMany({
    where: { restaurantId: user.restaurantId! },
    orderBy: { createdAt: "asc" },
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
    <DashboardShell title="Génération d’éléments" subtitle="Générez plusieurs éléments à partir d’un modèle : tables avec QR code, catégories et plats." links={links}>
      {sp.error && <div className="notice bad" style={{ marginBottom: 14 }}>{sp.error}</div>}
      {sp.ok && <div className="notice good" style={{ marginBottom: 14 }}>{sp.ok}</div>}
      <div className="notice" style={{ marginBottom: 20 }}>
        Chaque ligne du modèle correspond à un élément créé dans votre restaurant. Les tables générées reçoivent automatiquement leur QR code.
      </div>

      <div className="gen-grid">
        <div className="card" style={{ padding: 22 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 20 }}>Générer des tables</h2>
          <form action={generateTablesAction}>
            <div className="form-row">
              <div className="field">
                <label className="label">Préfixe</label>
                <input className="input" name="prefix" defaultValue="Table" placeholder="Table, Terrasse..." />
              </div>
              <div className="field">
                <label className="label">Nombre (max 50)</label>
                <input className="input" name="count" type="number" min={1} max={50} defaultValue={6} required />
              </div>
            </div>
            <div className="field">
              <label className="label">Numéro de départ</label>
              <input className="input" name="start" type="number" min={1} defaultValue={1} required />
            </div>
            <button className="btn btn-primary" type="submit">Générer les tables</button>
          </form>
          <p className="muted" style={{ marginTop: 12, fontSize: 13 }}>Exemple : « Table 1 », « Table 2 », etc. Les noms déjà utilisés sont ignorés.</p>
        </div>

        <div className="card" style={{ padding: 22 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 20 }}>Générer des catégories</h2>
          <form action={generateCategoriesAction}>
            <div className="field">
              <label className="label">Noms (un par ligne ou séparés par une virgule)</label>
              <textarea className="input" name="names" rows={6} placeholder={"Entrées\nPlats\nBoissons\nDesserts"} required />
            </div>
            <button className="btn btn-primary" type="submit">Générer les catégories</button>
          </form>
        </div>

        <div className="card" style={{ padding: 22 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 20 }}>Générer des plats</h2>
          <form action={generateDishesAction}>
            <div className="field">
              <label className="label">Modèle : Titre | Prix | Description</label>
              <textarea
                className="input"
                name="items"
                rows={8}
                placeholder={"Salade verte | 2500 | Tomates, concombre\nPoulet DG | 5500 | Servi avec du riz"}
                required
              />
            </div>
            <div className="form-row">
              <div className="field">
                <label className="label">Catégorie</label>
                <select className="input" name="categoryId" defaultValue="">
                  <option value="">Sans catégorie</option>
                  {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
                </select>
              </div>
              <div className="field">
                <label className="label">Image par défaut</label>
                <select className="input" name="imageUrl" defaultValue="">
                  <option value="">Aucune</option>
                  {DEFAULT_DISH_IMAGES.map((url, index) => <option key={url} value={url}>Image {index + 1}</option>)}
                </select>
              </div>
            </div>
            <button className="btn btn-primary" type="submit">Générer les plats</button>
          </form>
        </div>
      </div>
    </DashboardShell>
  );
}
