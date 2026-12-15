import { redirect } from "next/navigation";
import { getSession } from "./auth";

export async function requireRole(roles: string[]) {
  const user = await getSession();
  if (!user) redirect("/login");
  if (!roles.includes(user.role)) redirect("/login");
  return user;
}
