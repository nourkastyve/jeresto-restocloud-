import Link from "next/link";
import { getSession } from "@/lib/auth";
import { ResponsiveNav } from "@/components/ResponsiveNav";

export async function DashboardShell({
  title,
  subtitle,
  links,
  children,
}: {
  title: string;
  subtitle?: string;
  links: { href: string; label: string }[];
  children: React.ReactNode;
}) {
  const user = await getSession();
  const identity = `${user?.name || ""} · ${user?.role || ""}`;
  return (
    <>
      <header className="nav glass">
        <div className="container nav-inner">
          <Link href="/" className="brand"><span className="brand-mark">J</span><span>JeResto</span></Link>
          <ResponsiveNav
            desktop={
              <>
                <span className="nav-user" style={{ fontSize: 13 }}>{identity}</span>
                <form action="/api/auth/logout" method="post"><button className="btn btn-ghost btn-sm" type="submit">Déconnexion</button></form>
              </>
            }
            mobile={
              <>
                <span className="muted" style={{ fontSize: 13 }}>{identity}</span>
                <form action="/api/auth/logout" method="post"><button className="btn btn-ghost btn-sm" type="submit">Déconnexion</button></form>
              </>
            }
          />
        </div>
      </header>
      <div className="layout">
        <aside className="side">
          <div className="side-label">Navigation</div>
          {links.map((l) => <Link key={l.href} href={l.href}>{l.label}</Link>)}
        </aside>
        <main className="main">
          <h1 className="page-title">{title}</h1>
          {subtitle && <p className="page-sub">{subtitle}</p>}
          {children}
        </main>
      </div>
    </>
  );
}
