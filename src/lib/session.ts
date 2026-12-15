import { cookies } from "next/headers";
import { prisma } from "./prisma";

const COOKIE = "rc_table_session";

export async function getTableSession() {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (!token) return null;
  const session = await prisma.tableSession.findUnique({
    where: { token },
    include: { table: true, restaurant: true },
  });
  if (!session) return null;
  if (session.expiresAt < new Date()) return null;
  return session;
}

export async function setTableSessionCookie(token: string, expiresAt: Date) {
  const store = await cookies();
  store.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearTableSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE);
}
