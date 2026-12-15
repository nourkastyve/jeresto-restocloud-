import Link from "next/link";
import { getSession } from "@/lib/auth";
import { ResponsiveNav } from "@/components/ResponsiveNav";

export async function Nav() {
  const user = await getSession();
  const dash =
    user?.role === "SUPER_ADMIN" ? "/admin"
    : user?.role === "GERANT" ? "/dashboard/gerant"
    : user?.role === "MANAGER" ? "/dashboard/manager"
    : user?.role === "SERVEUR" ? "/dashboard/serveur"
    : user?.role === "CUISINIER" ? "/dashboard/cuisinier"
    : "/login";

  const links = (
    <>
      <Link href="/#restaurants" className="btn btn-ghost btn-sm">Restaurants</Link>
      {user ? (
        <>
          <Link href={dash} className="btn btn-primary btn-sm">Mon espace</Link>
          <form action="/api/auth/logout" method="post">
            <button className="btn btn-ghost btn-sm" type="submit">Déconnexion</button>
          </form>
        </>
      ) : (
        <Link href="/login" className="btn btn-primary btn-sm">Connexion</Link>
      )}
    </>
  );

  return (
    <header className="nav glass">
      <div className="container nav-inner">
        <Link href="/" className="brand">
          <span className="brand-mark">J</span>
          <span>JeResto</span>
        </Link>
        <ResponsiveNav desktop={links} mobile={links} />
      </div>
    </header>
  );
}
