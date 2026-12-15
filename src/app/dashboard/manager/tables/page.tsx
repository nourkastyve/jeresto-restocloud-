import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guards";
import { DashboardShell } from "@/components/dashboard/Shell";
import { createTableAction, deleteTableAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function TablesPage({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const user = await requireRole(["MANAGER", "GERANT"]);
  const sp = await searchParams;
  const rid = user.restaurantId!;
  const tables = await prisma.table.findMany({ where: { restaurantId: rid }, orderBy: { createdAt: "asc" } });
  const base = process.env.NEXT_PUBLIC_BASE_URL || "";
  const links = [
    { href: user.role === "GERANT" ? "/dashboard/gerant" : "/dashboard/manager/orders", label: "Vue d’ensemble" },
    { href: "/dashboard/manager/menu", label: "Menu" },
    { href: "/dashboard/manager/tables", label: "Tables & QR" },
    { href: "/dashboard/manager/orders", label: "Commandes" },
    { href: "/dashboard/manager/stats", label: "Stats & exports" },
    { href: "/dashboard/manager/generate", label: "Génération" },
  ];
  return (
    <DashboardShell title="Tables & QR codes" subtitle="Créez les tables et imprimez/partagez leur QR code." links={links}>
      {sp.error && <div className="notice bad" style={{marginBottom:14}}>{sp.error}</div>}
      {sp.ok && <div className="notice good" style={{marginBottom:14}}>{sp.ok}</div>}
      <div className="grid grid-2" style={{alignItems:"start"}}>
        <div className="card" style={{padding:22}}>
          <h2 style={{margin:"0 0 14px", fontSize:20}}>Créer une table</h2>
          <form action={createTableAction}>
            <div className="field"><label className="label">Nom de la table</label><input className="input" name="name" required placeholder="Table 1 / Terrasse A..." /></div>
            <button className="btn btn-primary" type="submit">Créer la table</button>
          </form>
          <p className="muted" style={{marginTop:14, fontSize:13}}>Le QR code pointe vers la page de session de la table.</p>
        </div>
        <div className="card" style={{padding:22}}>
          <h2 style={{margin:"0 0 14px", fontSize:20}}>Tables ({tables.length})</h2>
          <div className="stack">
            {tables.length === 0 && <div className="muted">Aucune table.</div>}
            {tables.map(t => {
              const path = `/t/${t.qrToken}`;
              const qrSrc = `/api/qr?token=${encodeURIComponent(t.qrToken)}`;
              return (
                <div key={t.id} className="table-row">
                  <img src={qrSrc} alt={`QR ${t.name}`} width={96} height={96} style={{borderRadius:12, border:"1px solid var(--line)", background:"#fff"}} />
                  <div style={{flex:1}}>
                    <div style={{fontWeight:700}}>{t.name}</div>
                    <div className="muted" style={{fontSize:12, wordBreak:"break-all"}}>{path}</div>
                    <div style={{display:"flex", gap:8, marginTop:8, flexWrap:"wrap"}}>
                      <a className="btn btn-ghost btn-sm" href={qrSrc} download={`qr-${t.name}.png`}>Télécharger QR</a>
                      <a className="btn btn-ghost btn-sm" href={path} target="_blank">Ouvrir</a>
                      <form action={deleteTableAction.bind(null, t.id)}><button className="btn btn-danger btn-sm" type="submit">Supprimer</button></form>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          { !base && <p className="muted" style={{marginTop:12, fontSize:12}}>Astuce: définissez <code>NEXT_PUBLIC_BASE_URL</code> pour des liens absolus.</p> }
        </div>
      </div>
    </DashboardShell>
  );
}
