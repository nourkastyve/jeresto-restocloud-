import { loginAction } from "./actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const sp = await searchParams;
  return (
    <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24 }}>
      <div className="card" style={{ width: "100%", maxWidth: 440, padding: 28 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 18 }}>
          <span className="brand-mark">J</span>
          <span style={{ fontWeight: 700, fontSize: 22, letterSpacing: "-0.02em" }}>JeResto</span>
        </div>
        <h1 style={{ margin: "0 0 6px", fontSize: 30, letterSpacing: "-0.02em" }}>Connexion</h1>
        <p className="muted" style={{ margin: "0 0 22px" }}>Accédez à votre espace restaurant.</p>
        {sp.error && <div className="notice bad" style={{ marginBottom: 14 }}>{sp.error}</div>}
        <form action={loginAction}>
          <input type="hidden" name="next" value={sp.next || ""} />
          <div className="field">
            <label className="label" htmlFor="email">Email</label>
            <input className="input" id="email" name="email" type="email" required placeholder="vous@restaurant.com" />
          </div>
          <div className="field">
            <label className="label" htmlFor="password">Mot de passe</label>
            <input className="input" id="password" name="password" type="password" required placeholder="••••••••" />
          </div>
          <button className="btn btn-primary" style={{ width: "100%", marginTop: 8 }} type="submit">Se connecter</button>
        </form>
        <p className="muted" style={{ marginTop: 18, fontSize: 13, lineHeight: 1.5 }}>
          Gérant, manager, serveur, cuisinier : utilisez les identifiants créés par votre gérant. Super-admin : compte configuré par la plateforme.
        </p>
      </div>
    </main>
  );
}
