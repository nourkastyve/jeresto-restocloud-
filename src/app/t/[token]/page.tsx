import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Nav } from "@/components/Nav";
import { getTableSession } from "@/lib/session";
import { startSessionAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function TablePage({ params, searchParams }: { params: Promise<{ token: string }>; searchParams: Promise<{ error?: string }> }) {
  const { token } = await params;
  const sp = await searchParams;
  const table = await prisma.table.findUnique({ where: { qrToken: token }, include: { restaurant: true } });
  if (!table) return notFound();

  const session = await getTableSession();
  if (session && session.tableId === table.id) {
    redirect(`/t/${token}/menu`);
  }

  return (
    <>
      <Nav />
      <main style={{ minHeight: "calc(100vh - 65px)", display: "grid", placeItems: "center", padding: 24 }}>
        <div className="card" style={{ width: "100%", maxWidth: 480, padding: 28 }}>
          <p className="pill accent" style={{ marginBottom: 14 }}>Table scannée</p>
          <h1 style={{ margin: "0 0 6px", fontSize: 32, letterSpacing: "-0.02em" }}>{table.restaurant.name}</h1>
          <p className="muted" style={{ margin: "0 0 8px" }}>{table.name}</p>
          <p className="muted" style={{ margin: "0 0 22px", fontSize: 14 }}>Entrez votre nom pour accéder au menu et commander depuis votre téléphone.</p>
          {sp.error && <div className="notice bad" style={{ marginBottom: 14 }}>{sp.error}</div>}
          <form action={startSessionAction}>
            <input type="hidden" name="tableToken" value={token} />
            <div className="field">
              <label className="label" htmlFor="name">Votre nom</label>
              <input className="input" id="name" name="name" required minLength={2} placeholder="Ex: Nour" />
            </div>
            <button className="btn btn-accent" style={{ width: "100%", marginTop: 6 }} type="submit">Accéder au menu</button>
          </form>
          <p className="muted" style={{ marginTop: 16, fontSize: 12 }}>Session valable 4 heures sur cet appareil.</p>
        </div>
      </main>
    </>
  );
}
