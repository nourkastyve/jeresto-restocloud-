"use server";

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createSession, verifyPassword } from "@/lib/auth";

const homeFor = (role: string) =>
  role === "SUPER_ADMIN" ? "/admin"
  : role === "GERANT" ? "/dashboard/gerant"
  : role === "MANAGER" ? "/dashboard/manager"
  : role === "SERVEUR" ? "/dashboard/serveur"
  : role === "CUISINIER" ? "/dashboard/cuisinier"
  : "/";

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  const next = String(formData.get("next") || "");

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    redirect("/login?error=" + encodeURIComponent("Identifiants incorrects."));
  }
  await createSession({
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    restaurantId: user.restaurantId,
  });
  redirect(next || homeFor(user.role));
}
