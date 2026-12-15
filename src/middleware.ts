import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const secret = new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret");

const roleHomes: Record<string, string> = {
  SUPER_ADMIN: "/admin",
  GERANT: "/dashboard/gerant",
  MANAGER: "/dashboard/manager/orders",
  SERVEUR: "/dashboard/serveur",
  CUISINIER: "/dashboard/cuisinier",
};

async function getRole(req: NextRequest) {
  const token = req.cookies.get("rc_session")?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return (payload as any).role as string | undefined;
  } catch {
    return null;
  }
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const role = await getRole(req);

  if (pathname === "/login") {
    if (role && roleHomes[role]) return NextResponse.redirect(new URL(roleHomes[role], req.url));
    return NextResponse.next();
  }

  if (pathname.startsWith("/admin")) {
    if (role !== "SUPER_ADMIN") return NextResponse.redirect(new URL("/login", req.url));
  }
  if (pathname.startsWith("/dashboard/gerant")) {
    if (role !== "GERANT") return NextResponse.redirect(new URL("/login", req.url));
  }
  if (pathname.startsWith("/dashboard/manager/menu")) {
    if (!role || !["MANAGER", "GERANT", "SERVEUR"].includes(role)) return NextResponse.redirect(new URL("/login", req.url));
  } else if (pathname.startsWith("/dashboard/manager")) {
    if (!role || !["MANAGER", "GERANT"].includes(role)) return NextResponse.redirect(new URL("/login", req.url));
  }
  if (pathname.startsWith("/dashboard/serveur")) {
    if (!role || !["SERVEUR", "MANAGER", "GERANT"].includes(role)) return NextResponse.redirect(new URL("/login", req.url));
  }
  if (pathname.startsWith("/dashboard/cuisinier")) {
    if (!role || !["CUISINIER", "MANAGER", "GERANT"].includes(role)) return NextResponse.redirect(new URL("/login", req.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/login", "/admin/:path*", "/dashboard/:path*"] };
