import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guards";
import { DashboardShell } from "@/components/dashboard/Shell";
import { formatFcfa } from "@/lib/utils";
import { DEFAULT_DISH_IMAGES } from "@/lib/constants";
import { createCategoryAction, createDishAction, toggleDishAction, deleteDishAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function MenuPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const user = await requireRole(["MANAGER", "GERANT"]);
  const sp = await searchParams;
  const rid = user.restaurantId!;
  const [categories, dishes] = await Promise.all([
    prisma.category.findMany({ where: { restaurantId: rid }, orderBy: { createdAt: "asc" } }),
    prisma.dish.findMany({ where: { restaurantId: rid }, include: { category: true }, orderBy: { createdAt: "desc" } }),
  ]);

  const links = [
    { href: user.role === "GERANT" ? "/dashboard/gerant" : "/dashboard/manager/orders", label: "Vue d’ensemble" },
    { href: "/dashboard/manager/menu", label: "Menu" },
    { href: "/dashboard/manager/tables", label: "Tables & QR" },
    { href: "/dashboard/manager/orders", label: "Commandes" },
    { href: "/dashboard/manager/stats", label: "Stats & exports" },
    { href: "/dashboard/manager/generate", label: "Génération" },
  ];

  return (
    <DashboardShell title="Menu" subtitle="Créez les catégories et les plats. Images par défaut, URL, ou import fichier (caméra possible sur mobile)." links={links}>
      {sp.error && <div className="notice bad" style={{marginBottom:14}}>{sp.error}</div>}
      {sp.ok && <div className="notice good" style={{marginBottom:14}}>{sp.ok}</div>}
      <div className="grid grid-2" style={{alignItems:"start"}}>
        <div className="card" style={{padding:22}}>
          <h2 style={{margin:"0 0 14px", fontSize:20}}>Ajouter une catégorie</h2>
          <form action={createCategoryAction}>
            <div className="field"><label className="label">Nom</label><input className="input" name="name" required placeholder="Entrées, Plats, Boissons..." /></div>
            <button className="btn btn-primary" type="submit">Ajouter</button>
          </form>
          <div className="divider" />
          <h2 style={{margin:"0 0 14px", fontSize:20}}>Ajouter un plat</h2>
          <form action={createDishAction} encType="multipart/form-data">
            <div className="field"><label className="label">Titre</label><input className="input" name="title" required placeholder="Poulet DG" /></div>
            <div className="field"><label className="label">Description</label><textarea className="input" name="description" rows={3} placeholder="Ingrédients, détails..." /></div>
            <div className="form-row">
              <div className="field"><label className="label">Prix (FCFA)</label><input className="input" name="price" type="number" min={0} required /></div>
              <div className="field">
                <label className="label">Catégorie</label>
                <select className="input" name="categoryId" defaultValue="">
                  <option value="">Sans catégorie</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
            </div>
            <div className="field">
              <label className="label">Image par défaut</label>
              <select className="input" name="defaultImage" defaultValue={DEFAULT_DISH_IMAGES[0]}>
                <option value="">Aucune</option>
                {DEFAULT_DISH_IMAGES.map((u,i)=> <option key={u} value={u}>Image {i+1}</option>)}
              </select>
            </div>
            <div className="field"><label className="label">Ou URL image</label><input className="input" name="imageUrl" placeholder="https://..." /></div>
            <div className="field"><label className="label">Ou importer / filmer</label><input className="input" name="imageFile" type="file" accept="image/*" capture="environment" /></div>
            <div className="field"><label className="label">Options / allergènes (optionnel)</label><input className="input" name="options" placeholder="Arachides, sans gluten..." /></div>
            <button className="btn btn-primary" type="submit">Créer le plat</button>
          </form>
        </div>

        <div className="card" style={{padding:22}}>
          <h2 style={{margin:"0 0 14px", fontSize:20}}>Plats ({dishes.length})</h2>
          <div className="stack">
            {dishes.length === 0 && <div className="muted">Aucun plat.</div>}
            {dishes.map(d => (
              <div key={d.id} className="dish-row">
                <div style={{width:72, height:72, borderRadius:12, background:"#f3f3f3", overflow:"hidden", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center"}}>
                  {d.imageUrl ? <img src={d.imageUrl} alt={d.title} style={{width:"100%",height:"100%",objectFit:"cover"}} /> : "🍽️"}
                </div>
                <div style={{flex:1, minWidth:0}}>
                  <div style={{display:"flex", justifyContent:"space-between", gap:8}}>
                    <div style={{fontWeight:700}}>{d.title}</div>
                    <span className={`pill ${d.available?"good":"bad"}`}>{d.available?"Disponible":"Indispo"}</span>
                  </div>
                  <div className="muted" style={{fontSize:13}}>{d.category?.name || "Sans catégorie"} · {formatFcfa(d.price)}</div>
                  <div style={{display:"flex", gap:8, marginTop:8, flexWrap:"wrap"}}>
                    <form action={toggleDishAction.bind(null, d.id, !d.available)}><button className="btn btn-ghost btn-sm" type="submit">{d.available?"Désactiver":"Activer"}</button></form>
                    <form action={deleteDishAction.bind(null, d.id)}><button className="btn btn-danger btn-sm" type="submit">Supprimer</button></form>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
